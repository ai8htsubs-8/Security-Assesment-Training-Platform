"""
Seed script to populate the database with sample training content.
Creates a sample course with slides and quizzes for testing.
"""

# Import models first to ensure proper relationship resolution
from app.models.course import Course, Slide, Quiz
from sqlalchemy.orm import Session
from app.database.database import SessionLocal
from datetime import datetime


# -------------------------------------------------------------------
# Sample course data
# -------------------------------------------------------------------
SAMPLE_COURSE = {
    "title": "Introduction to Security Awareness",
    "description": "A comprehensive introduction to cybersecurity best practices and common threats",
    "duration_minutes": 60,
    "is_active": True,
}

SAMPLE_SLIDES = [
    {
        "slide_number": 1,
        "title": "Welcome to Security Awareness Training",
        "content": """
        <h2>Welcome!</h2>
        <p>This training will help you understand:</p>
        <ul>
            <li>Common cybersecurity threats</li>
            <li>How to protect company data</li>
            <li>Best practices for password security</li>
            <li>How to identify phishing attempts</li>
        </ul>
        <p><strong>Important:</strong> You must spend at least 60 seconds on each slide and pass the quiz to proceed.</p>
        """,
        "timer_duration": 60,
        "quiz": {
            "question": "What is the primary goal of this security awareness training?",
            "option_a": "To learn programming",
            "option_b": "To understand cybersecurity threats and best practices",
            "option_c": "To install software",
            "option_d": "To design websites",
            "correct_answer": "b",
            "explanation": "The primary goal is to help you understand cybersecurity threats and learn best practices to protect company data."
        }
    },
    {
        "slide_number": 2,
        "title": "Password Security",
        "content": """
        <h2>Creating Strong Passwords</h2>
        <p>A strong password should:</p>
        <ul>
            <li>Be at least 12 characters long</li>
            <li>Include uppercase and lowercase letters</li>
            <li>Include numbers and special characters</li>
            <li>Not contain dictionary words or personal information</li>
            <li>Be unique for each account</li>
        </ul>
        <p><strong>Never:</strong></p>
        <ul>
            <li>Share your password with anyone</li>
            <li>Write passwords on sticky notes</li>
            <li>Use the same password across multiple accounts</li>
            <li>Use simple patterns like "123456" or "password"</li>
        </ul>
        """,
        "timer_duration": 60,
        "quiz": {
            "question": "What is the minimum recommended length for a strong password?",
            "option_a": "6 characters",
            "option_b": "8 characters",
            "option_c": "12 characters",
            "option_d": "20 characters",
            "correct_answer": "c",
            "explanation": "A strong password should be at least 12 characters long to provide adequate security."
        }
    },
    {
        "slide_number": 3,
        "title": "Recognizing Phishing Attacks",
        "content": """
        <h2>What is Phishing?</h2>
        <p>Phishing is a type of cyber attack where attackers try to trick you into revealing sensitive information.</p>

        <h3>Common Signs of Phishing:</h3>
        <ul>
            <li>Urgent or threatening language</li>
            <li>Requests for personal or financial information</li>
            <li>Suspicious sender email addresses</li>
            <li>Poor grammar and spelling</li>
            <li>Unexpected attachments or links</li>
            <li>Too-good-to-be-true offers</li>
        </ul>

        <h3>What to Do:</h3>
        <ul>
            <li>Verify the sender before clicking any links</li>
            <li>Hover over links to see the actual URL</li>
            <li>Report suspicious emails to IT security</li>
            <li>Never provide credentials via email</li>
        </ul>
        """,
        "timer_duration": 60,
        "quiz": {
            "question": "Which of the following is NOT a common sign of a phishing email?",
            "option_a": "Urgent or threatening language",
            "option_b": "Professional formatting and correct grammar",
            "option_c": "Requests for personal information",
            "option_d": "Suspicious sender email address",
            "correct_answer": "b",
            "explanation": "Professional formatting and correct grammar are NOT signs of phishing. Phishing emails often have poor grammar and spelling errors."
        }
    },
    {
        "slide_number": 4,
        "title": "Data Protection Best Practices",
        "content": """
        <h2>Protecting Company Data</h2>

        <h3>Physical Security:</h3>
        <ul>
            <li>Lock your computer when leaving your desk</li>
            <li>Don't leave sensitive documents unattended</li>
            <li>Use privacy screens in public areas</li>
            <li>Secure mobile devices and laptops</li>
        </ul>

        <h3>Digital Security:</h3>
        <ul>
            <li>Use encryption for sensitive data</li>
            <li>Only use approved cloud storage services</li>
            <li>Don't send sensitive data via unencrypted email</li>
            <li>Regularly backup important data</li>
        </ul>

        <h3>Access Control:</h3>
        <ul>
            <li>Only access data you need for your job</li>
            <li>Don't share login credentials</li>
            <li>Report lost or stolen devices immediately</li>
        </ul>
        """,
        "timer_duration": 60,
        "quiz": {
            "question": "What should you do when leaving your desk?",
            "option_a": "Leave your computer running for colleagues to use",
            "option_b": "Lock your computer",
            "option_c": "Share your password with your manager",
            "option_d": "Leave sensitive documents on your desk",
            "correct_answer": "b",
            "explanation": "You should always lock your computer when leaving your desk to prevent unauthorized access."
        }
    },
    {
        "slide_number": 5,
        "title": "Training Complete",
        "content": """
        <h2>Congratulations!</h2>
        <p>You have completed the Security Awareness Training.</p>

        <h3>Key Takeaways:</h3>
        <ul>
            <li>✓ Create strong, unique passwords for each account</li>
            <li>✓ Be vigilant about phishing attempts</li>
            <li>✓ Protect company data both physically and digitally</li>
            <li>✓ Report security incidents immediately</li>
        </ul>

        <p><strong>Remember:</strong> Security is everyone's responsibility!</p>

        <p>If you have any questions or concerns about security, please contact the IT Security team.</p>
        """,
        "timer_duration": 60,
        "quiz": {
            "question": "Who is responsible for security in the organization?",
            "option_a": "Only the IT department",
            "option_b": "Only managers",
            "option_c": "Everyone",
            "option_d": "Only the security team",
            "correct_answer": "c",
            "explanation": "Security is everyone's responsibility. Every employee plays a crucial role in protecting company data and systems."
        }
    }
]


# -------------------------------------------------------------------
# Seeding logic
# -------------------------------------------------------------------
def seed():
    """Seed the database with sample training content."""

    db: Session = SessionLocal()

    try:
        # Check if course already exists
        existing_course = db.query(Course).filter(Course.title == SAMPLE_COURSE["title"]).first()

        if existing_course:
            print(f"[SEED] Course '{SAMPLE_COURSE['title']}' already exists. Skipping.")
            return

        print(f"[SEED] Creating course: {SAMPLE_COURSE['title']}")

        # Create the course
        new_course = Course(
            title=SAMPLE_COURSE["title"],
            description=SAMPLE_COURSE["description"],
            duration_minutes=SAMPLE_COURSE["duration_minutes"],
            is_active=SAMPLE_COURSE["is_active"],
            created_at=datetime.utcnow(),
            updated_at=datetime.utcnow()
        )
        db.add(new_course)
        db.flush()  # Get the course ID

        # Create slides and quizzes
        for slide_data in SAMPLE_SLIDES:
            print(f"[SEED] Creating slide {slide_data['slide_number']}: {slide_data['title']}")

            new_slide = Slide(
                course_id=new_course.id,
                slide_number=slide_data["slide_number"],
                title=slide_data["title"],
                content=slide_data["content"],
                timer_duration=slide_data["timer_duration"],
                created_at=datetime.utcnow(),
                updated_at=datetime.utcnow()
            )
            db.add(new_slide)
            db.flush()  # Get the slide ID

            # Create quiz for this slide
            quiz_data = slide_data["quiz"]
            print(f"[SEED] Creating quiz for slide {slide_data['slide_number']}")

            new_quiz = Quiz(
                slide_id=new_slide.id,
                question=quiz_data["question"],
                option_a=quiz_data["option_a"],
                option_b=quiz_data["option_b"],
                option_c=quiz_data["option_c"],
                option_d=quiz_data["option_d"],
                correct_answer=quiz_data["correct_answer"],
                explanation=quiz_data.get("explanation", ""),
                created_at=datetime.utcnow()
            )
            db.add(new_quiz)

        db.commit()
        print(f"[SEED] Successfully created course with {len(SAMPLE_SLIDES)} slides and quizzes.")

    except Exception as e:
        print(f"[SEED ERROR] Rolling back due to exception: {e}")
        db.rollback()
        raise

    finally:
        db.close()


# -------------------------------------------------------------------
# Entrypoint
# -------------------------------------------------------------------
if __name__ == "__main__":
    print("Seeding database with sample training content...")
    seed()
    print("Done!")
