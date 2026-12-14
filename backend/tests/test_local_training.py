"""Exercise the local learner build using disposable files and a separate DB."""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

import seed_training_content
from app.database import database
from app.models.training_session import TrainingSession
from app.models.user import User
from run_training import create_app


ORIGIN = "http://127.0.0.1:3000"


@pytest.fixture
def site(tmp_path, monkeypatch):
    dist = tmp_path / "frontend" / "dist"
    dist.mkdir(parents=True)
    (dist / "index.html").write_text("Training", encoding="utf-8")
    engine = create_engine("sqlite:///" + (tmp_path / ".local/training.db").as_posix())
    sessions = sessionmaker(bind=engine)
    monkeypatch.setenv("DATABASE_URL", "sqlite:///:memory:")
    monkeypatch.setattr(database, "engine", engine)
    monkeypatch.setattr(database, "SessionLocal", sessions)
    monkeypatch.setattr(seed_training_content, "SessionLocal", sessions)
    try:
        yield create_app(tmp_path)
    finally:
        engine.dispose()


def local_client(site):
    return TestClient(site, base_url=ORIGIN, client=("127.0.0.1", 50000),
                      headers={"Origin": ORIGIN})


def test_local_dashboard_and_training(site, tmp_path):
    with local_client(site) as browser:
        assert browser.get("/").text == browser.get("/employee/dashboard").text == "Training"
        assert browser.get("/health").json()["status"] == "healthy"
        me = browser.get("/api/users/me").json()
        assert me["role"] == "employee" and "hashed_password" not in me
        result = browser.put("/api/users/me", json={"full_name": "Taylor", "role": "admin"})
        assert result.json()["role"] == "employee"
        course_id = browser.get("/api/training/my-courses").json()[0]["id"]
        slide = browser.get(f"/api/courses/{course_id}").json()["slides"][0]
        session = browser.post("/api/training/sessions/", json={"course_id": course_id}).json()
        url = f"/api/training/sessions/{session['id']}"
        assert session["user_id"] == me["id"]
        progress = {"training_session_id": session["id"], "slide_id": slide["id"],
                    "time_spent": slide["timer_duration"]}
        result = browser.post(url + "/progress", json=progress)
        assert result.status_code == 200, result.text
        quiz = slide["quizzes"][0]
        attempt = {"quiz_id": quiz["id"], "slide_progress_id": result.json()["id"],
                   "selected_answer": quiz["correct_answer"]}
        assert browser.post(url + "/quiz", json=attempt).json()["is_correct"]
        assert browser.get(url + "/progress").json()["current_slide_number"] == 2

    with local_client(create_app(tmp_path)) as reopened:
        assert reopened.get("/api/users/me").json()["full_name"] == "Taylor"
        assert reopened.get(url + "/progress").json()["current_slide_number"] == 2
        assert len(reopened.get("/api/courses").json()) == 1
    assert not (tmp_path / ".local/demo-logins.json").exists()


def test_only_local_learner_routes(site):
    with database.SessionLocal() as db:
        assert db.query(User).count() == 1
        foreign_session = TrainingSession(user_id=999, course_id=1)
        db.add(foreign_session)
        db.commit()
        other_id = foreign_session.id
    with local_client(site) as browser:
        for path in ["/api/users", "/api/auth/login", "/api/training/reports/completion"]:
            assert browser.get(path).status_code == 404
        assert browser.post("/api/auth/login", json={}).status_code in {404, 405}
        assert browser.get(f"/api/training/sessions/{other_id}/progress").status_code == 404
        assert browser.get("/", headers={"Host": "example.test"}).status_code == 400
        assert browser.put("/api/users/me", headers={"Origin": "http://example.test"},
                           json={"full_name": "Other"}).status_code == 403
    with TestClient(site, base_url=ORIGIN, client=("192.0.2.1", 50000)) as remote:
        assert remote.get("/api/users/me").status_code == 403
