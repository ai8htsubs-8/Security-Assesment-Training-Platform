# Security Awareness Training Platform

Practice recognizing phishing messages, protecting passwords, and handling sensitive information. The included course has five timed lessons with quizzes, progress tracking, and a printable completion certificate.

**Local use only.** The dashboard opens without signing in. Everyone using the same installation shares one learner profile. Use sample details and keep the app on your computer. See the [educational use notice](DISCLAIMER.md).

## Quick start

The release was tested with Python 3.13 and Node.js 22 with npm. Run the following commands from a terminal.

### Windows PowerShell

```powershell
git clone https://github.com/ai8htsubs-8/Security-Assesment-Training-Platform.git
Set-Location Security-Assesment-Training-Platform
python -m venv .local\venv
.\.local\venv\Scripts\python.exe -m pip install -r backend\requirements.txt
npm.cmd --prefix frontend ci
npm.cmd --prefix frontend run build
.\.local\venv\Scripts\python.exe backend\run_training.py
```

### macOS and Linux

```sh
git clone https://github.com/ai8htsubs-8/Security-Assesment-Training-Platform.git
cd Security-Assesment-Training-Platform
python3 -m venv .local/venv
.local/venv/bin/python -m pip install -r backend/requirements.txt
npm --prefix frontend ci
npm --prefix frontend run build
.local/venv/bin/python backend/run_training.py
```

Open [the training dashboard](http://127.0.0.1:3000). Leave the terminal running while you use the app. Press **Ctrl+C** to stop it. To restart, run just the final command from the project folder. If port 3000 is busy, append `--port 3300` and open [port 3300](http://127.0.0.1:3300).

## Take the course

1. Open **My Profile** to choose the name shown on the certificate.
2. Select **Start Training** on the dashboard. Keep the lesson tab active while its timer runs.
3. Answer each quiz and continue to the next lesson. After the final quiz, choose **Finish Module**.
4. Select **Download Certificate** and use the browser's print dialog to print or save a PDF.

The first launch creates a new SQLite database at `.local/training.db`. Your profile and progress stay in that file across restarts. A fresh clone includes the course content and starts with no previous attempts.

## Development

React and TypeScript provide the interface. FastAPI serves the frontend and the learner API from the same loopback address. Rebuild the frontend after changing its source. The server health check is available at [the health endpoint](http://127.0.0.1:3000/health).

To run the backend tests, use the virtual environment's Python in place of `python` below. Tests use temporary databases.

```sh
python -m pip install -r backend/requirements-test.txt
python -m pytest backend/tests
```

## Credits

This single-learner edition adapts the Security Awareness Training Platform by www-ai8ht-pro. See the repository's [license](LICENSE) and [educational use notice](DISCLAIMER.md).
