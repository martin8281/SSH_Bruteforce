# SSH Bruteforce & Authentication Assessment Tool

<div align="center">

<img src="banner.svg" width="100%" alt="SSH Auth Assessment Tool" />

<br/>

![Python](https://img.shields.io/badge/Python-3.11-3776ab?style=for-the-badge&logo=python&logoColor=white)
![Django](https://img.shields.io/badge/Django-4.2-092e20?style=for-the-badge&logo=django&logoColor=white)
![Celery](https://img.shields.io/badge/Celery-5.3-37814a?style=for-the-badge&logo=celery&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-8.x-dc382d?style=for-the-badge&logo=redis&logoColor=white)
![Channels](https://img.shields.io/badge/WebSockets-Channels%204.x-blue?style=for-the-badge)
![Paramiko](https://img.shields.io/badge/Engine-Paramiko-orange?style=for-the-badge)

</div>

---

## 📌 Project Overview

**SSH Bruteforce & Authentication Assessment Tool** is a centralized web-based cybersecurity testing dashboard designed to evaluate SSH server authentication resilience against dictionary attacks. Built with a responsive **Django** dashboard and an asynchronous **Celery + Redis** backend, it allows security analysts and students to execute multithreaded credential verification against target systems while streaming discoveries in **real time via WebSockets**.

> ⚠️ **Educational & Authorized Assessment Notice**: This software is intended strictly for educational purposes, academic demonstration, and authorized security audits on systems with explicit written testing permissions.

---

## 🧠 System Architecture & Core Logic

The application solves the challenge of running heavy, blocking network I/O operations without freezing the web interface by decoupling the user request lifecycle, the background scanning engine, and live reporting.

<div align="center">

<img src="flow.svg" width="100%" alt="Architecture Flow" />

</div>

```mermaid
flowchart TD
    subgraph Browser ["Frontend (Web Browser)"]
        UI["Web UI: Input Target & Wordlists"]
        WS["WebSocket Listener (ws://localhost:8000/ws/output/)"]
    end

    subgraph Django_App ["Django & Daphne Web Server"]
        View["Django View (/scan)"]
        Consumer["RealtimeOutput WebSocket Consumer"]
    end

    subgraph Queue_Layer ["Message & Channel Layer"]
        Redis_Broker["Redis: Task Queue (DB 0)"]
        Redis_Channels["Redis: Channels Layer ('output' group)"]
    end

    subgraph Celery_Engine ["Celery Background Engine"]
        Task["crack(host, user, passw, port)"]
        WorkerThreads["8 Worker Threads + queue.Queue"]
        ParamikoEngine["Paramiko SSH Client (AutoAddPolicy)"]
    end

    subgraph Storage ["Persistent Storage"]
        JSONOutput["app/output/<host>.json"]
        SQLiteDB["db.sqlite3 (User Auth & Sessions)"]
    end

    UI -->|"POST /scan (Host, Port, Wordlists)"| View
    View -->|"crack.apply_async()"| Redis_Broker
    Redis_Broker --> Task
    Task --> WorkerThreads
    WorkerThreads --> ParamikoEngine
    ParamikoEngine -->|"SSH Connect Attempt"| TargetHost["Target SSH Host"]

    ParamikoEngine -->|"On Match / Output"| Redis_Channels
    Redis_Channels --> Consumer
    Consumer -->|"Push via WebSocket"| WS
    WS --> UI

    Task -->|"Dump scan metadata & results"| JSONOutput
```

### Detailed Execution Logic

1. **User Initiation**:
   - The user inputs target details (`host`, `port`), and file paths to a username list (`user.txt`) and password list (`pass.txt`).
   - The client submits an asynchronous AJAX request to `/scan`.

2. **Non-Blocking Dispatch via Celery**:
   - Instead of processing the scan inside the HTTP request loop (which would cause gateway timeouts), the view validates paths and enqueues the `crack` task via **Celery**, backed by **Redis**.
   - An immediate response returning a `task_id` is sent back to the browser.

3. **Multithreaded Queue Processing**:
   - The Celery worker loads the usernames and passwords.
   - Passwords are placed into a thread-safe `queue.Queue`.
   - **8 concurrent worker threads** are spawned. Each thread dequeues passwords and iterates through target usernames.

4. **SSH Authentication Engine (`paramiko`)**:
   - Each connection attempt uses `paramiko.SSHClient` with `AutoAddPolicy()`.
   - **Authentication Failure** (`paramiko.AuthenticationException`): Handled gracefully, proceeding to the next credential.
   - **Connection/Socket Drop** (`paramiko.SSHException`): Retried up to 3 times before moving forward.
   - **Successful Login**: The client captures host, username, and password, marks the credential as valid, and closes the connection.

5. **Real-Time Live Streaming via WebSockets**:
   - As matches are identified, `helper.py` dispatches them to Django Channels' `output` broadcast group via `async_to_sync(channel_layer.group_send)`.
   - The **Daphne ASGI** server delivers the findings directly to the open browser WebSocket (`ws://localhost:8000/ws/output/`), appending results to the live dashboard dynamically without refreshing.

6. **Persistent Logging**:
   - Upon completion, full scan settings and findings are saved as structured JSON under `Project/app/output/<host>.json` (with automatic revision indexing `_1`, `_2` to avoid overwriting).
   - Scans are accessible through the web **History** tab.

---

## 🛠️ Major Specifications & Tech Stack

| Component | Technology | Version | Purpose |
|:---|:---|:---|:---|
| **Programming Language** | Python | 3.11+ | Core language environment |
| **Web Framework** | Django | 4.2.3 | Web routing, user authentication, MVC architecture |
| **ASGI / Web Server** | Daphne | 4.2.3 | ASGI interface supporting concurrent HTTP & WebSockets |
| **Real-Time Layer** | Django Channels | 4.0.0 | WebSocket protocol handling and group messaging |
| **Task Queue** | Celery | 5.3+ | Asynchronous task scheduling and background execution |
| **Message Broker** | Redis | 8.x / 5.x+ | In-memory broker for Celery tasks & Channels layer |
| **SSH Client Engine** | Paramiko | 2.12+ / 3.x | Low-level SSHv2 network protocol implementation |
| **Frontend UI** | Bootstrap 5 (NiceAdmin) | 5.x | Responsive dashboard, progress bars, interactive widgets |
| **Frontend Scripting** | JavaScript / jQuery | 3.x | AJAX polling, form dispatch, WebSocket event handlers |
| **Database** | SQLite3 | 3.x | User accounts, sessions, and Django application metadata |

---

## 🚀 How to Run the Project (Quick Start)

### Prerequisites
- **Python 3.10+ / 3.11** installed.
- **Redis Server** installed and running on port `6379`.
  - Windows: Portable Redis 8 via WinGet (`winget install taizod1024.redis-windows-fork`) or Redis 5.
  - Linux: `sudo apt install redis-server && sudo systemctl start redis`.

---

### Step 1: Clone and Set Up Environment

```bash
# Clone the repository
git clone https://github.com/martin8281/SSH_Bruteforce.git
cd SSH_Bruteforce

# Activate existing virtual environment or create one
python -m venv venv

# Windows
venv\Scripts\activate

# Linux / macOS
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

---

### Step 2: Database Initialization

```bash
cd Project
python manage.py migrate
```

---

### Step 3: Run the 3 Essential Services

To operate the full stack (web interface, broker, and worker), run these 3 components:

#### 1️⃣ Start Redis Server (Port 6379)
```bash
redis-server
```

#### 2️⃣ Start Celery Worker (In `Project/` Directory)
> 💡 **Windows Users**: Always append `-P solo` because Windows does not support Celery's default prefork process pooling.

```bash
# Windows
celery -A Project worker -l info -P solo

# Linux / macOS
celery -A Project worker -l info
```

#### 3️⃣ Start Django / Daphne ASGI Web Server
```bash
# Inside Project/ directory
python manage.py runserver 127.0.0.1:8000
```

---

### Step 4: Access the Dashboard

1. Open your browser and navigate to: **[http://127.0.0.1:8000](http://127.0.0.1:8000)**
2. Click **Create an account** or sign in with an existing user.
3. In the navigation sidebar, select **Scan**:
   - **Host Name**: Target IP or hostname (e.g., `192.168.1.50`)
   - **Port**: Default is `22`
   - **User List**: Full path to wordlist (e.g., `C:\Users\Admin\CHRIST\S3\Project\SSH\user.txt`)
   - **Password List**: Full path to wordlist (e.g., `C:\Users\Admin\CHRIST\S3\Project\SSH\pass.txt`)
4. Click **Start Scan** to view live cracked credentials stream in real time.
5. Visit **History** to review past audit logs and downloaded JSON reports.

---

## 📁 Repository Directory Structure

```text
SSH_Bruteforce/
├── .gitignore                      # Excluded cache, venv, and local databases
├── README.md                       # Comprehensive project documentation
├── SSH Bruteforcer.code-workspace  # VS Code workspace settings
├── pass.txt                        # Sample password wordlist
├── user.txt                        # Sample username wordlist
├── paths.txt                       # Wordlist dictionary references
├── banner.svg                      # Readme graphical banner
├── features.svg                    # Readme features infographic
├── flow.svg                        # Readme process flow graphic
│
└── Project/                        # Main Django Application Root
    ├── manage.py                   # Django CLI management script
    ├── db.sqlite3                  # Local SQLite database
    ├── Project/                    # Project Configuration Module
    │   ├── asgi.py                 # ASGI & Channels ProtocolTypeRouter
    │   ├── celery.py               # Celery app initialization & broker config
    │   ├── settings.py             # Django settings, Redis host, Channel layers
    │   ├── urls.py                 # Global route definitions
    │   └── wsgi.py                 # WSGI entry point
    │
    ├── app/                        # Main Application Module
    │   ├── consumers.py            # RealtimeOutput WebSocket consumer
    │   ├── helper.py               # Multithreaded SSH Paramiko crack engine
    │   ├── routing.py              # WebSocket URL route ('ws/output/')
    │   ├── tasks.py                # Celery @shared_task definition
    │   ├── views.py                # HTTP view controllers (Login, Scan, History)
    │   └── output/                 # Generated scan result JSON files
    │
    ├── templates/                  # HTML Templates
    │   ├── Login.html              # Authentication sign-in
    │   ├── Register.html           # User account creation
    │   ├── Dashboard-Main.html     # Base dashboard container
    │   ├── Scan.html               # New scan input & live output container
    │   ├── History.html            # Past scans table & JSON report viewer
    │   ├── sidebar.html            # Navigation sidebar
    │   └── topbar.html             # Profile & header bar
    │
    └── static/                     # Assets (CSS, JS, Vendor Libraries)
        ├── js/custome.js           # AJAX scan triggers & WebSocket listener
        └── vendor/                 # Bootstrap, ApexCharts, TinyMCE
```

---

## 👤 Author & Academic Context

- **Author**: Martin Thomas
- **Program**: M.Sc. Artificial Intelligence & Cyber Security
- **Institution**: CHRIST (Deemed to be University)
- **GitHub**: [@martin8281](https://github.com/martin8281)
- **Repository**: [https://github.com/martin8281/SSH_Bruteforce](https://github.com/martin8281/SSH_Bruteforce)
