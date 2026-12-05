
import { useEffect, useState } from "react";
import {
  Activity, ArrowRight, ArrowUpRight, Award, BrainCircuit,
  BriefcaseBusiness, Bug, CheckCircle2, ChevronDown,
  ChevronRight, CircleHelp, Code2, FileCode2, Flame,
  Gauge, LayoutDashboard, Lightbulb, Lock, LogOut,
  Menu, ShieldCheck, Sparkles, Target, Terminal,
  Trophy, TrendingUp, Users, X, Zap
} from "lucide-react";
import "./index.css";

const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const challengesFallback = [
  {
    id: 1,
    title: "Two Sum",
    difficulty: "Easy",
    points: 10,
    category: "Arrays",
    description: "Given an array of integers and a target, return the indices of two numbers that add up to the target.",
    input: "nums = [2, 7, 11, 15], target = 9",
    output: "[0, 1]"
  },
  {
    id: 2,
    title: "Longest Substring",
    difficulty: "Medium",
    points: 30,
    category: "Strings",
    description: "Find the length of the longest substring without repeating characters.",
    input: 's = "abcabcbb"',
    output: "3"
  },
  {
    id: 3,
    title: "Merge Intervals",
    difficulty: "Medium",
    points: 30,
    category: "Arrays",
    description: "Merge all overlapping intervals.",
    input: "[[1,3],[2,6],[8,10]]",
    output: "[[1,6],[8,10]]"
  },
  {
    id: 4,
    title: "Minimum Path Sum",
    difficulty: "Hard",
    points: 60,
    category: "Dynamic Programming",
    description: "Find the minimum sum path through a grid.",
    input: "[[1,3,1],[1,5,1],[4,2,1]]",
    output: "7"
  },
  {
    id: 5,
    title: "Graph Shortest Path",
    difficulty: "Expert",
    points: 100,
    category: "Graphs",
    description: "Find shortest paths in a weighted graph.",
    input: "Weighted graph",
    output: "Shortest distances"
  }
];

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem("nexora_user") || "null");
  } catch {
    return null;
  }
}

function App() {
  const [token, setToken] = useState(
    localStorage.getItem("nexora_token") || ""
  );

  const [user, setUser] = useState(readStoredUser);
  const [authPage, setAuthPage] = useState("login");
  const [active, setActive] = useState("Dashboard");
  const [mobileMenu, setMobileMenu] = useState(false);

  const [code, setCode] = useState(
    'password = "admin123"\n\nuser_input = input("Enter command: ")\nresult = eval(user_input)\n\ntry:\n    print(result)\nexcept:\n    pass'
  );

  const [selectedFileName, setSelectedFileName] = useState("main.py");
  const [previousCode, setPreviousCode] = useState("");
  const [showPreviousCode, setShowPreviousCode] = useState(false);

  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [profile, setProfile] = useState(null);
  const [challenges, setChallenges] = useState(challengesFallback);
  const [selectedChallenge, setSelectedChallenge] = useState(null);

  const [submissionCode, setSubmissionCode] = useState(
    "def two_sum(nums, target):\n    seen = {}\n    for i, num in enumerate(nums):\n        complement = target - num\n        if complement in seen:\n            return [seen[complement], i]\n        seen[num] = i\n    return []"
  );

  const [submitting, setSubmitting] = useState(false);
  const [submissions, setSubmissions] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [arenaMode, setArenaMode] = useState("Pure Arena");

  const [careerGoal, setCareerGoal] = useState("Cloud & DevOps Engineer");
  const [careerGenerated, setCareerGenerated] = useState(false);

  const [mentorQuestion, setMentorQuestion] = useState("");
  const [mentorHistory, setMentorHistory] = useState([]);

  const [adminStats, setAdminStats] = useState(null);
  const [adminUsers, setAdminUsers] = useState([]);
  const [adminSubmissions, setAdminSubmissions] = useState([]);
  const [adminError, setAdminError] = useState("");

  const [authForm, setAuthForm] = useState({
    username: "",
    email: "",
    password: ""
  });

  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // API helper
  async function api(path, options = {}) {
    const headers = {
      ...(options.body
        ? { "Content-Type": "application/json" }
        : {}),
      ...(token
        ? { Authorization: `Bearer ${token}` }
        : {}),
      ...options.headers
    };

    const response = await fetch(`${API}${path}`, {
      ...options,
      headers
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        data.detail ||
        data.message ||
        `Request failed (${response.status})`
      );
    }

    return data;
  }

  // Logout
  function logout() {
    if (token) {
      fetch(`${API}/api/arena/logout`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`
        }
      }).catch(() => {});
    }

    localStorage.removeItem("nexora_token");
    localStorage.removeItem("nexora_user");

    setToken("");
    setUser(null);
    setProfile(null);
    setActive("Dashboard");
    setAuthPage("login");
    setSelectedChallenge(null);
    setAnalysis(null);
    setPreviousCode("");
  }

  // Login and registration
  async function authenticate(event) {
    event.preventDefault();

    setAuthError("");
    setAuthLoading(true);

    try {
      const endpoint =
        authPage === "register"
          ? "/api/arena/register"
          : "/api/arena/login";

      const payload =
        authPage === "register"
          ? authForm
          : {
              email: authForm.email,
              password: authForm.password
            };

      const data = await api(endpoint, {
        method: "POST",
        body: JSON.stringify(payload)
      });

      if (authPage === "register") {
        setAuthPage("login");

        setAuthError(
          "Account created successfully. Please log in."
        );

        setAuthForm(prev => ({
          ...prev,
          password: ""
        }));

        return;
      }

      if (!data.access_token) {
        throw new Error(
          "Login succeeded but the server did not return an access token."
        );
      }

      const loggedInUser = data.user || {
        id: data.user_id ?? data.id,
        username: data.username,
        email: data.email,
        points: data.points ?? 0,
        role: data.role || "user"
      };

      if (!loggedInUser.username) {
        throw new Error(
          "The server did not return valid user details."
        );
      }

      localStorage.setItem("nexora_token", data.access_token);
      localStorage.setItem("nexora_user", JSON.stringify(loggedInUser));

      setToken(data.access_token);
      setUser(loggedInUser);

      setAuthForm({
        username: "",
        email: "",
        password: ""
      });

    } catch (err) {
      setAuthError(err.message);
    } finally {
      setAuthLoading(false);
    }
  }

  // Load user workspace
  async function loadWorkspace() {
    try {
      const [
        me,
        challengeData,
        submissionData,
        leaderboardData
      ] = await Promise.all([
        api("/api/arena/me"),
        api("/api/arena/challenges"),
        api("/api/arena/submissions"),
        api("/api/arena/leaderboard")
      ]);

      setProfile(me);

      const challengeList = Array.isArray(challengeData)
        ? challengeData
        : challengeData.challenges || challengesFallback;

      const submissionList = Array.isArray(submissionData)
        ? submissionData
        : submissionData.submissions || [];

      const leaderboardList = Array.isArray(leaderboardData)
        ? leaderboardData
        : leaderboardData.leaderboard || [];

      setChallenges(challengeList);
      setSubmissions(submissionList);
      setLeaderboard(leaderboardList);

      const updatedUser = {
        ...user,
        ...me
      };

      setUser(updatedUser);

      localStorage.setItem(
        "nexora_user",
        JSON.stringify(updatedUser)
      );

      setError("");

    } catch (err) {
      if (
        err.message.includes("401") ||
        err.message.toLowerCase().includes("token") ||
        err.message.toLowerCase().includes("unauthorized")
      ) {
        logout();
      } else {
        setError(err.message);
      }
    }
  }

  // Load admin workspace
  async function loadAdmin() {
    setAdminError("");

    try {
      const [stats, users, records] = await Promise.all([
        api("/api/arena/admin/stats"),
        api("/api/arena/admin/users"),
        api("/api/arena/admin/submissions")
      ]);

      setAdminStats(stats);

      setAdminUsers(
        Array.isArray(users)
          ? users
          : users.users || []
      );

      setAdminSubmissions(
        Array.isArray(records)
          ? records
          : records.submissions || []
      );

    } catch (err) {
      setAdminError(err.message);
    }
  }

  // Workspace initialization
  useEffect(() => {
    if (token) {
      loadWorkspace();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // Admin initialization
  useEffect(() => {
    if (
      token &&
      active === "Admin Dashboard" &&
      user?.role === "admin"
    ) {
      loadAdmin();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, token]);

  // Code Intelligence: Upload Python files
  async function handleCodeFileUpload(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    setError("");
    setAnalysis(null);

    if (!file.name.toLowerCase().endsWith(".py")) {
      setError("Please upload a Python (.py) file.");
      event.target.value = "";
      return;
    }

    if (file.size > 100000) {
      setError("File is too large. Maximum size is 100 KB.");
      event.target.value = "";
      return;
    }

    try {
      const content = await file.text();

      if (!content.trim()) {
        throw new Error("The selected file is empty.");
      }

      setCode(content);
      setSelectedFileName(file.name);
    } catch (err) {
      setError(err.message || "Could not read the selected file.");
    }

    event.target.value = "";
  }

  // Code Intelligence: Analyze code
  async function analyzeCode() {
    if (!code.trim()) {
      setError("Please enter some Python code first.");
      return;
    }

    setLoading(true);
    setError("");
    setAnalysis(null);

    try {
      const response = await fetch(`${API}/api/analyze`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          code,
          language: "python",
          ...(previousCode.trim()
            ? { previous_code: previousCode }
            : {})
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Analysis failed.");
      }

      setAnalysis(data);

    } catch (err) {
      setError(
        err.message.toLowerCase().includes("fetch")
          ? "Cannot connect to NEXORA API. Check your backend connection."
          : err.message
      );
    } finally {
      setLoading(false);
    }
  }

  // Arena submission
  async function submitChallenge() {
    if (!selectedChallenge) return;

    setSubmitting(true);
    setError("");

    try {
      const result = await api("/api/arena/submit", {
        method: "POST",
        body: JSON.stringify({
          challenge_id: selectedChallenge.id,
          language: "python",
          code: submissionCode,
          explanation:
            "I used a dictionary to store previously visited values and find the complement in constant average time."
        })
      });

      setError(
        result.message ||
        `Submission status: ${result.status || "received"}`
      );

      await loadWorkspace();

    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  // Admin role management
  async function changeRole(userId, role) {
    try {
      await api(
        `/api/arena/admin/users/${userId}/role`,
        {
          method: "PATCH",
          body: JSON.stringify({ role })
        }
      );

      await loadAdmin();

    } catch (err) {
      setAdminError(err.message);
    }
  }

  // Navigation
  function navigate(page) {
    setActive(page);
    setMobileMenu(false);
    setError("");
  }

  // Learning Mentor placeholder
  function askMentor() {
    if (!mentorQuestion.trim()) return;

    setMentorHistory(prev => [
      ...prev,
      {
        question: mentorQuestion,
        answer:
          "The Learning Mentor interface is ready. Connect an AI mentor endpoint to enable generated answers."
      }
    ]);

    setMentorQuestion("");
  }

  const navigation = [
    {
      title: "OVERVIEW",
      items: [
        { label: "Dashboard", icon: LayoutDashboard }
      ]
    },
    {
      title: "INTELLIGENCE",
      items: [
        { label: "Code Intelligence", icon: Code2 },
        { label: "CareerLens", icon: BriefcaseBusiness },
        { label: "Learning Mentor", icon: BrainCircuit }
      ]
    },
    {
      title: "COMPETITION",
      items: [
        { label: "NEXORA Arena", icon: Trophy },
        { label: "Leaderboard", icon: TrendingUp }
      ]
    }
  ];

  if (user?.role === "admin") {
    navigation.push({
      title: "MANAGEMENT",
      items: [
        { label: "Admin Dashboard", icon: ShieldCheck }
      ]
    });
  }

  // Authentication screen
  if (!token || !user) {
    return (
      <AuthScreen
        page={authPage}
        setPage={setAuthPage}
        form={authForm}
        setForm={setAuthForm}
        error={authError}
        loading={authLoading}
        onSubmit={authenticate}
      />
    );
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-icon">
            <BrainCircuit size={24} />
          </div>

          <div>
            <h1>NEXORA</h1>
            <span>BUILD · LEARN · EVOLVE</span>
          </div>

          <button
            className="mobile-close"
            onClick={() => setMobileMenu(false)}
          >
            <X />
          </button>
        </div>

        <div className="workspace-switch">
          <div className="workspace-avatar">
            {(user.username || "U")[0].toUpperCase()}
          </div>

          <div className="workspace-info">
            <strong>{user.username || "Developer"}</strong>
            <span>
              {user.role === "admin"
                ? "Administrator"
                : "Personal workspace"}
            </span>
          </div>

          <ChevronDown size={16} />
        </div>

        <nav className="navigation">
          {navigation.map(group => (
            <div className="nav-group" key={group.title}>
              <p className="nav-heading">{group.title}</p>

              {group.items.map(({ label, icon: Icon }) => (
                <button
                  key={label}
                  className={`nav-link ${active === label ? "active" : ""}`}
                  onClick={() => navigate(label)}
                >
                  <Icon size={18} />
                  <span>{label}</span>

                  {label === "Code Intelligence" && (
                    <span className="nav-new">CORE</span>
                  )}

                  {label === "NEXORA Arena" && (
                    <span className="nav-new arena-tag">LIVE</span>
                  )}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon">
              <CircleHelp size={19} />
            </div>

            <strong>Need a hand?</strong>
            <p>Your AI journey starts with one question.</p>

            <button onClick={() => navigate("Learning Mentor")}>
              Explore mentor <ArrowUpRight size={14} />
            </button>
          </div>

          <div className="profile">
            <div className="profile-avatar">
              {(user.username || "U")[0].toUpperCase()}
            </div>

            <div>
              <strong>{user.username}</strong>
              <span>{user.email}</span>
            </div>

            <button
              className="icon-button"
              title="Logout"
              onClick={logout}
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>

      {mobileMenu && (
        <div
          className="mobile-overlay"
          onClick={() => setMobileMenu(false)}
        />
      )}

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu"
              onClick={() => setMobileMenu(true)}
            >
              <Menu />
            </button>

            <div className="breadcrumb">
              Workspace <ChevronRight size={14} />
              <strong>{active}</strong>
            </div>
          </div>

          <div className="topbar-right">
            <div className="system-status">
              <span className="status-dot" />
              NEXORA workspace
            </div>

            <div className="top-avatar">
              {(user.username || "U")[0].toUpperCase()}
            </div>
          </div>
        </header>

        <div className="page-content">
          {/* Dashboard */}
          {active === "Dashboard" && (
            <Dashboard
              navigate={navigate}
              profile={profile}
              submissions={submissions}
            />
          )}

          {/* Code Intelligence */}
          {active === "Code Intelligence" && (
            <section>
              <PageHeading
                eyebrow="DEVELOPMENT INTELLIGENCE"
                title="Code Intelligence"
                description="Understand your code, uncover security risks and discover why improvements matter."
              />

              <div className="panel code-panel">
                <div className="panel-heading">
                  <div>
                    <h3>
                      <Code2 size={19} /> Code Analyzer
                    </h3>
                    <p>
                      Python static analysis and Gemini-powered code intelligence.
                    </p>
                  </div>

                  <span className="status-pill">
                    <span /> API
                  </span>
                </div>

                <div className="editor-toolbar">
                  <span>
                    <FileCode2 size={15} /> {selectedFileName}
                  </span>

                  <label
                    htmlFor="code-file-upload"
                    className="primary-button"
                    style={{ cursor: "pointer" }}
                  >
                    <FileCode2 size={15} /> Upload .py
                  </label>

                  <input
                    id="code-file-upload"
                    type="file"
                    accept=".py,text/x-python"
                    onChange={handleCodeFileUpload}
                    style={{ display: "none" }}
                  />

                  <span className="language-label">PYTHON</span>
                </div>

                <textarea
                  className="code-editor"
                  value={code}
                  onChange={e => {
                    setCode(e.target.value);
                    setAnalysis(null);
                  }}
                  spellCheck="false"
                />

                <div style={{
                  padding: "16px 20px",
                  borderBottom: "1px solid rgba(255,255,255,0.08)"
                }}>
                  <button
                    className="secondary-button"
                    onClick={() => setShowPreviousCode(!showPreviousCode)}
                    style={{ marginBottom: showPreviousCode ? 14 : 0 }}
                  >
                    <ChevronDown
                      size={15}
                      style={{
                        transform: showPreviousCode
                          ? "rotate(180deg)"
                          : "none"
                      }}
                    />
                    {showPreviousCode
                      ? "Hide previous version"
                      : "Compare with previous version"}
                  </button>

                  {showPreviousCode && (
                    <>
                      <p className="muted-text">
                        Paste the older version of your code here.
                        Gemini will compare it with your current code.
                      </p>

                      <textarea
                        className="code-editor"
                        style={{ minHeight: 180 }}
                        value={previousCode}
                        onChange={e => setPreviousCode(e.target.value)}
                        placeholder="Paste your previous Python code here..."
                        spellCheck="false"
                      />
                    </>
                  )}
                </div>

                <div className="editor-footer">
                  <span>{code.split("\n").length} lines</span>

                  <button
                    className="primary-button"
                    onClick={analyzeCode}
                    disabled={loading}
                  >
                    <Sparkles size={16} />
                    {loading ? "Analyzing..." : "Analyze code"}
                  </button>
                </div>

                {error && (
                  <div className="error-message">{error}</div>
                )}
              </div>

              {analysis && (
                <div className="results-section">
                  <div className="result-score panel">
                    <div>
                      <span className="result-label">
                        CODE QUALITY SCORE
                      </span>

                      <h2>
                        {analysis.score ?? "—"}
                        <small>/100</small>
                      </h2>
                    </div>

                    <Gauge size={36} />
                  </div>

                  <div className="panel">
                    <div className="panel-heading">
                      <div>
                        <h3>Static analysis results</h3>
                        <p>Issues detected by the Python analyzer.</p>
                      </div>

                      <span className="result-count">
                        {analysis.issues?.length ?? 0} issues
                      </span>
                    </div>

                    {analysis.issues?.length ? (
                      <div className="issue-list">
                        {analysis.issues.map((issue, index) => (
                          <div className="issue-item" key={index}>
                            <div className={`issue-icon ${
                              (issue.severity || "low").toLowerCase()
                            }`}>
                              <Bug size={17} />
                            </div>

                            <div className="issue-content">
                              <strong>
                                {issue.title || issue.message || "Code issue"}
                              </strong>

                              <p>{issue.message || issue.description}</p>

                              <span>Line {issue.line ?? "—"}</span>
                            </div>

                            <span className={`severity ${
                              (issue.severity || "low").toLowerCase()
                            }`}>
                              {issue.severity || "INFO"}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="muted-text">
                        No static issues detected.
                      </p>
                    )}
                  </div>

                  {analysis.ai_status === "skipped" && (
                    <div className="error-message">
                      {analysis.ai_message}
                    </div>
                  )}

                  {analysis.ai_status === "unavailable" && (
                    <div className="error-message">
                      AI review unavailable: {analysis.ai_message}
                      {analysis.ai_error && ` ${analysis.ai_error}`}
                    </div>
                  )}

                  {analysis.ai_review && (
                    <AIReport review={analysis.ai_review} />
                  )}
                </div>
              )}
            </section>
          )}

          {/* Arena */}
          {active === "NEXORA Arena" && (
            <Arena
              challenges={challenges}
              selected={selectedChallenge}
              setSelected={setSelectedChallenge}
              mode={arenaMode}
              setMode={setArenaMode}
              code={submissionCode}
              setCode={setSubmissionCode}
              submit={submitChallenge}
              submitting={submitting}
              error={error}
            />
          )}

          {/* Leaderboard */}
          {active === "Leaderboard" && (
            <Leaderboard players={leaderboard} />
          )}

          {/* CareerLens */}
          {active === "CareerLens" && (
            <section>
              <PageHeading
                eyebrow="CAREER INTELLIGENCE"
                title="CareerLens"
                description="Choose your destination. Start building the skills to reach it."
              />

              <div className="panel career-panel">
                <div className="career-icon">
                  <Target size={25} />
                </div>

                <h3>Define your career goal</h3>
                <p>Choose a target role to create a starter roadmap.</p>

                <select
                  className="career-select"
                  value={careerGoal}
                  onChange={e => {
                    setCareerGoal(e.target.value);
                    setCareerGenerated(false);
                  }}
                >
                  <option>Cloud & DevOps Engineer</option>
                  <option>Full Stack Developer</option>
                  <option>AI / ML Engineer</option>
                  <option>Cybersecurity Analyst</option>
                  <option>Data Engineer</option>
                </select>

                <button
                  className="primary-button"
                  onClick={() => setCareerGenerated(true)}
                >
                  <Sparkles size={16} /> Generate roadmap
                </button>
              </div>

              {careerGenerated && (
                <div className="panel roadmap-panel">
                  <h3>Your starter roadmap</h3>

                  <p className="muted-text">
                    Target: {careerGoal}
                  </p>

                  {[
                    "Programming foundations",
                    "Core technical skills",
                    "Build practical projects",
                    "Cloud / industry tools",
                    "Portfolio and interview preparation"
                  ].map((step, i) => (
                    <div className="roadmap-step" key={step}>
                      <div className="roadmap-number">{i + 1}</div>
                      <div>
                        <strong>{step}</strong>
                        <p>
                          Study, practice and build evidence of this skill.
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Learning Mentor */}
          {active === "Learning Mentor" && (
            <section>
              <PageHeading
                eyebrow="PERSONAL LEARNING"
                title="Learning Mentor"
                description="Ask questions, organize your learning and track what you understand."
              />

              <div className="panel mentor-panel">
                <div className="mentor-welcome">
                  <div className="mentor-icon">
                    <BrainCircuit size={30} />
                  </div>

                  <h3>What do you want to learn?</h3>
                  <p>
                    The learning interface is ready. AI-generated answers
                    need a connected mentor endpoint.
                  </p>
                </div>

                {mentorHistory.map((item, i) => (
                  <div className="mentor-message" key={i}>
                    <strong>You: {item.question}</strong>
                    <p>{item.answer}</p>
                  </div>
                ))}

                <div className="mentor-input-row">
                  <input
                    value={mentorQuestion}
                    onChange={e => setMentorQuestion(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && askMentor()}
                    placeholder="Ask a learning question..."
                  />

                  <button
                    className="primary-button"
                    onClick={askMentor}
                  >
                    Send <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* Admin Dashboard */}
          {active === "Admin Dashboard" && user.role === "admin" && (
            <AdminDashboard
              stats={adminStats}
              users={adminUsers}
              submissions={adminSubmissions}
              error={adminError}
              changeRole={changeRole}
              refresh={loadAdmin}
            />
          )}
        </div>
      </main>
    </div>
  );
}

// Complete AI Code Intelligence Report
function AIReport({ review }) {
  const quality = review.quality_assessment || {};

  return (
    <div className="panel ai-report">
      <div className="panel-heading">
        <div>
          <h3>
            <BrainCircuit size={20} />
            NEXORA AI Code Intelligence
          </h3>
          <p>Deep code understanding powered by Gemini.</p>
        </div>

        <span className="status-pill">
          <span /> AI REVIEW COMPLETE
        </span>
      </div>

      <div className="ai-report-section">
        <h4>1. Overall understanding</h4>
        <p>{review.summary || "No summary available."}</p>
      </div>

      <div className="ai-report-section">
        <h4>2. Code purpose</h4>
        <p>{review.purpose || "Purpose not provided."}</p>
      </div>

      {review.overall_verdict && (
        <div className="ai-verdict">
          <Sparkles size={20} />
          <div>
            <strong>Overall verdict</strong>
            <p>{review.overall_verdict}</p>
          </div>
        </div>
      )}

      <div className="ai-report-section">
        <h4>3. How your code works</h4>

        {review.how_it_works?.length ? (
          review.how_it_works.map((step, i) => (
            <div className="roadmap-step" key={i}>
              <div className="roadmap-number">
                {step.step ?? i + 1}
              </div>

              <div>
                <strong>{step.title}</strong>
                <p>{step.explanation}</p>
              </div>
            </div>
          ))
        ) : (
          <p className="muted-text">No walkthrough available.</p>
        )}
      </div>

      <div className="ai-report-section">
        <h4>4. Important components</h4>

        {review.components?.length ? (
          review.components.map((item, i) => (
            <div className="ai-detail-card" key={i}>
              <strong>{item.name}</strong>
              <p>{item.purpose}</p>
              <span>{item.importance}</span>
            </div>
          ))
        ) : (
          <p className="muted-text">No components identified.</p>
        )}
      </div>

      <div className="ai-report-section">
        <h4>5. What is good about this code?</h4>

        {review.strengths?.length ? (
          review.strengths.map((item, i) => (
            <div className="ai-list-item" key={i}>
              <CheckCircle2 size={17} />
              <span>{item}</span>
            </div>
          ))
        ) : (
          <p className="muted-text">No strengths reported.</p>
        )}
      </div>

      <div className="ai-report-section">
        <h4>6. Code quality assessment</h4>

        <div className="quality-grid">
          {Object.entries(quality).map(([key, value]) => (
            <div className="quality-card" key={key}>
              <span>{key.replaceAll("_", " ")}</span>
              <p>{value}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="ai-report-section">
        <h4>7. Detected issues</h4>

        {review.detected_issues?.length ? (
          review.detected_issues.map((issue, i) => (
            <div className="issue-item" key={i}>
              <div className={`issue-icon ${
                (issue.severity || "medium").toLowerCase()
              }`}>
                <Bug size={17} />
              </div>

              <div className="issue-content">
                <strong>{issue.title || "AI finding"}</strong>
                <p>{issue.explanation}</p>
                <span>
                  Line {issue.line ?? "—"} · {issue.category || "General"}
                </span>
                <p>
                  <strong>Suggested fix:</strong>{" "}
                  {issue.suggestion}
                </p>
              </div>

              <span className={`severity ${
                (issue.severity || "medium").toLowerCase()
              }`}>
                {issue.severity || "INFO"}
              </span>
            </div>
          ))
        ) : (
          <p className="muted-text">
            No additional AI issues detected.
          </p>
        )}
      </div>

      <div className="ai-report-section">
        <h4>8. What changed and why?</h4>

        {review.changes?.length ? (
          review.changes.map((item, i) => (
            <div className="ai-detail-card" key={i}>
              <strong>{item.change}</strong>
              <p>
                <b>Reason:</b> {item.reason}
              </p>
              <span>
                <b>Benefit:</b> {item.benefit}
              </span>
            </div>
          ))
        ) : (
          <p className="muted-text">
            No changes were identified or suggested.
            Provide a previous version to compare development changes.
          </p>
        )}
      </div>

      <div className="ai-report-section">
        <h4>9. Suggested corrected code</h4>

        {review.corrected_code ? (
          <pre className="code-output">
            {review.corrected_code}
          </pre>
        ) : (
          <p className="muted-text">No corrected code was returned.</p>
        )}
      </div>

      <div className="ai-report-section">
        <h4>10. What can you learn from this code?</h4>

        {review.learning_points?.length ? (
          review.learning_points.map((item, i) => (
            <div className="ai-detail-card" key={i}>
              <strong>{item.concept}</strong>
              <p>{item.explanation}</p>
            </div>
          ))
        ) : (
          <p className="muted-text">No learning points returned.</p>
        )}
      </div>

      <div className="ai-report-section">
        <h4>11. Recommended next steps</h4>

        {review.next_steps?.length ? (
          review.next_steps.map((item, i) => (
            <div className="ai-detail-card" key={i}>
              <strong>
                {item.task}
                {" "}
                <span className={`severity ${
                  (item.priority || "medium").toLowerCase()
                }`}>
                  {item.priority || "medium"}
                </span>
              </strong>
              <p>{item.reason}</p>
            </div>
          ))
        ) : (
          <p className="muted-text">No next steps returned.</p>
        )}
      </div>

      <div className="ai-report-section">
        <h4>12. Expected behavior</h4>
        <p>{review.expected_output || "Not determinable from the provided code."}</p>
      </div>
    </div>
  );
}

// Authentication screen
function AuthScreen({
  page,
  setPage,
  form,
  setForm,
  error,
  loading,
  onSubmit
}) {
  const register = page === "register";

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="brand-icon">
            <BrainCircuit size={25} />
          </div>

          <div>
            <h1>NEXORA</h1>
            <span>BUILD · LEARN · EVOLVE</span>
          </div>
        </div>

        <div className="eyebrow">
          <Sparkles size={14} />
          YOUR INTELLIGENCE WORKSPACE
        </div>

        <h2>
          {register ? "Create your account." : "Welcome back."}
        </h2>

        <p className="auth-description">
          {register
            ? "Start building, learning and evolving with NEXORA."
            : "Sign in to continue your development journey."}
        </p>

        <form onSubmit={onSubmit}>
          {register && (
            <label>
              Username
              <input
                required
                minLength={3}
                value={form.username}
                onChange={e =>
                  setForm({ ...form, username: e.target.value })
                }
                placeholder="Your username"
              />
            </label>
          )}

          <label>
            Email address
            <input
              required
              type="email"
              value={form.email}
              onChange={e =>
                setForm({ ...form, email: e.target.value })
              }
              placeholder="you@example.com"
            />
          </label>

          <label>
            Password
            <input
              required
              minLength={6}
              type="password"
              value={form.password}
              onChange={e =>
                setForm({ ...form, password: e.target.value })
              }
              placeholder="Enter your password"
            />
          </label>

          {error && <div className="error-message">{error}</div>}

          <button
            className="primary-button auth-submit"
            disabled={loading}
          >
            {loading
              ? "Please wait..."
              : register
                ? "Create account"
                : "Sign in"}

            <ArrowRight size={16} />
          </button>
        </form>

        <p className="auth-switch">
          {register ? "Already have an account?" : "New to NEXORA?"}

          <button
            onClick={() => setPage(register ? "login" : "register")}
          >
            {register ? "Sign in" : "Create account"}
          </button>
        </p>

        <div className="auth-security">
          <Lock size={14} />
          Secure account authentication
        </div>
      </div>
    </div>
  );
}

// Page heading
function PageHeading({ eyebrow, title, description }) {
  return (
    <section className="welcome-row page-heading">
      <div>
        <div className="eyebrow">
          <Sparkles size={14} /> {eyebrow}
        </div>

        <h2>{title}</h2>
        <p>{description}</p>
      </div>
    </section>
  );
}

// Main dashboard
function Dashboard({ navigate, profile, submissions }) {
  return (
    <>
      <section className="welcome-row">
        <div>
          <div className="eyebrow">
            <Sparkles size={14} />
            YOUR INTELLIGENCE WORKSPACE
          </div>

          <h2>Build something extraordinary.</h2>

          <p>
            Your development journey, all in one intelligent workspace.
          </p>
        </div>

        <button
          className="primary-button"
          onClick={() => navigate("Code Intelligence")}
        >
          <Zap size={16} /> New analysis
        </button>
      </section>

      <section className="hero-card">
        <div className="hero-content">
          <div className="hero-tag">
            <Zap size={14} /> THE NEXORA ECOSYSTEM
          </div>

          <h2>
            Think smarter.
            <br />
            <span>Build beyond limits.</span>
          </h2>

          <p>
            From understanding your code to testing your skills,
            turn your potential into measurable progress.
          </p>

          <button
            className="hero-button"
            onClick={() => navigate("NEXORA Arena")}
          >
            Enter NEXORA Arena <ArrowUpRight size={17} />
          </button>
        </div>

        <div className="hero-visual">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="orbit orbit-three" />
          <div className="core-glow" />

          <div className="core-icon">
            <BrainCircuit size={52} />
          </div>

          <div className="float-chip chip-one">
            <Code2 size={15} /> CODE AI
          </div>

          <div className="float-chip chip-two">
            <ShieldCheck size={15} /> SECURE
          </div>

          <div className="float-chip chip-three">
            <Trophy size={15} /> COMPETE
          </div>
        </div>
      </section>

      <section className="stats-grid">
        <Stat
          icon={<FileCode2 />}
          label="Modules"
          value="06"
          note="Connected workspace"
        />

        <Stat
          icon={<Trophy />}
          label="Challenges solved"
          value={profile?.solved_challenges ?? 0}
          note="Verified completions"
        />

        <Stat
          icon={<Gauge />}
          label="Submissions"
          value={submissions.length}
          note="Your arena activity"
        />

        <Stat
          icon={<TrendingUp />}
          label="Your points"
          value={profile?.points ?? 0}
          note="Earn points in Arena"
        />
      </section>

      <section className="section-heading">
        <div>
          <h3>Your intelligence modules</h3>
          <p>Tools designed to help you think, create and grow.</p>
        </div>
      </section>

      <section className="modules-grid">
        <Module
          icon={<Code2 />}
          color="violet"
          label="CORE MODULE"
          title="Code Intelligence"
          description="Analyze code, uncover bugs and identify security risks."
          action="Open module"
          onClick={() => navigate("Code Intelligence")}
        />

        <Module
          icon={<Trophy />}
          color="orange"
          label="COMPETITION"
          title="NEXORA Arena"
          description="Solve coding challenges, defend solutions and compete."
          action="Enter Arena"
          onClick={() => navigate("NEXORA Arena")}
        />

        <Module
          icon={<BriefcaseBusiness />}
          color="blue"
          label="CAREER"
          title="CareerLens"
          description="Discover your direction and build a career roadmap."
          action="Explore careers"
          onClick={() => navigate("CareerLens")}
        />

        <Module
          icon={<BrainCircuit />}
          color="green"
          label="LEARNING"
          title="LEARNING"
          description="Understand difficult concepts and practice new skills."
          action="Start learning"
          onClick={() => navigate("Learning Mentor")}
        />
      </section>

      <section className="bottom-grid">
        <div className="panel">
          <div className="panel-heading">
            <div>
              <h3>Quick start</h3>
              <p>Make your first move.</p>
            </div>

            <Zap size={18} />
          </div>

          <button
            className="quick-action"
            onClick={() => navigate("Code Intelligence")}
          >
            <Code2 />
            <div>
              <strong>Analyze your code</strong>
              <span>Find bugs and improve quality</span>
            </div>
            <ArrowUpRight />
          </button>

          <button
            className="quick-action"
            onClick={() => navigate("NEXORA Arena")}
          >
            <Trophy />
            <div>
              <strong>Solve a challenge</strong>
              <span>Test your problem-solving skills</span>
            </div>
            <ArrowUpRight />
          </button>

          <button
            className="quick-action"
            onClick={() => navigate("CareerLens")}
          >
            <Target />
            <div>
              <strong>Build a career roadmap</strong>
              <span>Choose your next destination</span>
            </div>
            <ArrowUpRight />
          </button>
        </div>

        <div className="panel">
          <div className="panel-heading">
            <div>
              <h3>Platform status</h3>
              <p>Current MVP capabilities.</p>
            </div>

            <Activity size={18} />
          </div>

          <div className="status-row">
            <CheckCircle2 /> Python analyzer <span>Ready</span>
          </div>

          <div className="status-row">
            <CheckCircle2 /> Arena catalogue <span>Ready</span>
          </div>

          <div className="status-row">
            <CheckCircle2 /> Account authentication <span>Ready</span>
          </div>

          <div className="status-row">
            <CheckCircle2 /> Live leaderboard <span>Ready</span>
          </div>
        </div>
      </section>
    </>
  );
}

// Stat card
function Stat({ icon, label, value, note }) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        <div className="stat-icon">{icon}</div>
      </div>

      <strong>{value}</strong>
      <small>{note}</small>
    </div>
  );
}

// Module card
function Module({
  icon,
  color,
  label,
  title,
  description,
  action,
  onClick
}) {
  return (
    <div className="module-card">
      <div className="module-top">
        <div className={`module-icon ${color}`}>{icon}</div>
        <span className="module-label">{label}</span>
      </div>

      <h4>{title}</h4>
      <p>{description}</p>

      <button onClick={onClick}>
        {action} <ArrowUpRight size={16} />
      </button>
    </div>
  );
}

// Arena
function Arena({
  challenges,
  selected,
  setSelected,
  mode,
  setMode,
  code,
  setCode,
  submit,
  submitting,
  error
}) {
  return (
    <section>
      <PageHeading
        eyebrow="COMPETITIVE DEVELOPMENT"
        title="NEXORA Arena"
        description="Solve problems. Demonstrate understanding. Earn your rank."
      />

      <div className="arena-banner">
        <div>
          <div className="hero-tag">
            <Flame size={14} /> THE CHALLENGE STARTS HERE
          </div>

          <h3>Code. Think. Defend.</h3>

          <p>
            Your score should reflect more than just getting the answer.
          </p>
        </div>

        <Trophy size={58} />
      </div>

      <div className="mode-panel panel">
        <div>
          <h3>Choose your competition mode</h3>
          <p>Different rules. Separate rankings.</p>
        </div>

        <div className="mode-options">
          <button
            className={`mode-option ${
              mode === "Pure Arena" ? "selected" : ""
            }`}
            onClick={() => setMode("Pure Arena")}
          >
            <ShieldCheck size={20} />
            <strong>Pure Arena</strong>
            <span>No AI assistance under the competition rules.</span>
          </button>

          <button
            className={`mode-option ${
              mode === "AI Arena" ? "selected" : ""
            }`}
            onClick={() => setMode("AI Arena")}
          >
            <BrainCircuit size={20} />
            <strong>AI Arena</strong>
            <span>AI allowed. Explain and defend your solution.</span>
          </button>
        </div>

        <div className="mode-note">
          <Lightbulb size={16} />
          Selected mode: <strong>{mode}</strong>.
          These are rules, not AI-detection guarantees.
        </div>
      </div>

      <div className="section-heading arena-section-heading">
        <div>
          <h3>Available challenges</h3>
          <p>Choose a problem and explore its requirements.</p>
        </div>

        <span className="result-count">
          {challenges.length} challenges
        </span>
      </div>

      <div className="challenge-layout">
        <div className="challenge-list">
          {challenges.map(ch => (
            <button
              key={ch.id}
              className={`challenge-card ${
                selected?.id === ch.id ? "challenge-selected" : ""
              }`}
              onClick={() => setSelected(ch)}
            >
              <div className="challenge-main">
                <span className={`difficulty ${
                  (ch.difficulty || "easy").toLowerCase()
                }`}>
                  {ch.difficulty}
                </span>

                <h4>{ch.title}</h4>
                <p>{ch.category}</p>
              </div>

              <div className="challenge-points">
                <Award size={16} /> {ch.points} pts
              </div>
            </button>
          ))}
        </div>

        <div className="panel challenge-detail">
          {selected ? (
            <>
              <div className="detail-top">
                <span className={`difficulty ${
                  (selected.difficulty || "easy").toLowerCase()
                }`}>
                  {selected.difficulty}
                </span>

                <span className="challenge-points">
                  <Award size={16} /> {selected.points} points
                </span>
              </div>

              <h3>{selected.title}</h3>
              <p>{selected.description}</p>

              <h4>Example input</h4>
              <pre>
                {selected.example_input ||
                  selected.input ||
                  "See problem description"}
              </pre>

              <h4>Expected output</h4>
              <pre>
                {selected.expected_output ||
                  selected.output ||
                  "See problem description"}
              </pre>

              <h4>Your Python solution</h4>

              <textarea
                className="code-editor submission-editor"
                value={code}
                onChange={e => setCode(e.target.value)}
                spellCheck="false"
              />

              <div className="editor-footer">
                <span>Python</span>

                <button
                  className="primary-button"
                  disabled={submitting}
                  onClick={submit}
                >
                  {submitting ? "Submitting..." : "Submit solution"}
                  <ArrowRight size={15} />
                </button>
              </div>

              {error && <div className="error-message">{error}</div>}
            </>
          ) : (
            <div className="empty-state">
              <Code2 size={32} />
              <h3>Select a challenge</h3>
              <p>Choose a problem from the list to view its details.</p>
            </div>
          )}
        </div>
      </div>

      <div className="integrity-strip">
        <ShieldCheck size={23} />
        <div>
          <strong>NEXORA Integrity Engine</strong>
          <p>
            Solution explanations and follow-up defense checks measure
            understanding, not guess whether AI was used.
          </p>
        </div>
      </div>
    </section>
  );
}

// Leaderboard
function Leaderboard({ players }) {
  return (
    <section>
      <PageHeading
        eyebrow="GLOBAL COMPETITION"
        title="Leaderboard"
        description="Compete, earn points and track your progress."
      />

      <div className="leaderboard-summary">
        <div className="panel">
          <Trophy />
          <strong>Global rankings</strong>
          <span>Ranked by earned points.</span>
        </div>

        <div className="panel">
          <Users />
          <strong>Player profiles</strong>
          <span>Points and solved problems.</span>
        </div>

        <div className="panel">
          <Award />
          <strong>Achievements</strong>
          <span>Progress through challenges.</span>
        </div>
      </div>

      <div className="panel leaderboard-panel">
        <div className="panel-heading">
          <div>
            <h3>
              <Trophy size={19} /> Top competitors
            </h3>
            <p>Live Arena leaderboard.</p>
          </div>

          <span className="preview-tag">LIVE</span>
        </div>

        {players.length ? (
          players.map((p, i) => (
            <div
              className="leader-row"
              key={p.username || p.id || i}
            >
              <div className={`leader-rank rank-${i + 1}`}>
                {i + 1}
              </div>

              <div className="leader-avatar">
                {(p.username || "U")[0].toUpperCase()}
              </div>

              <div className="leader-info">
                <strong>{p.username || "Developer"}</strong>
                <span>
                  {p.solved_challenges ?? p.solved ?? 0} solved
                </span>
              </div>

              <div className="leader-solved">
                {p.solved_challenges ?? p.solved ?? 0} solved
              </div>

              <div className="leader-points">
                {p.points ?? 0} pts
              </div>
            </div>
          ))
        ) : (
          <p className="muted-text">
            No leaderboard entries yet. Solve a challenge to get started.
          </p>
        )}
      </div>
    </section>
  );
}

// Admin Dashboard
function AdminDashboard({
  stats,
  users,
  submissions,
  error,
  changeRole,
  refresh
}) {
  return (
    <section>
      <PageHeading
        eyebrow="PLATFORM MANAGEMENT"
        title="Admin Dashboard"
        description="Monitor NEXORA users, activity, challenges and submissions."
      />

      {error && <div className="error-message">{error}</div>}

      <div className="admin-toolbar">
        <span className="status-pill">
          <span /> ADMIN ACCESS
        </span>

        <button className="primary-button" onClick={refresh}>
          Refresh data <Activity size={15} />
        </button>
      </div>

      <div className="stats-grid">
        <Stat
          icon={<Users />}
          label="Total users"
          value={stats?.total_users ?? "—"}
          note="Registered accounts"
        />

        <Stat
          icon={<ShieldCheck />}
          label="Administrators"
          value={stats?.total_admins ?? "—"}
          note="Privileged accounts"
        />

        <Stat
          icon={<Terminal />}
          label="Submissions"
          value={stats?.total_submissions ?? "—"}
          note="Total attempts"
        />

        <Stat
          icon={<CheckCircle2 />}
          label="Accepted"
          value={stats?.accepted_submissions ?? "—"}
          note="Accepted submissions"
        />
      </div>

      <div className="panel admin-panel">
        <div className="panel-heading">
          <div>
            <h3>
              <Users size={18} /> User management
            </h3>
            <p>Manage registered NEXORA accounts and roles.</p>
          </div>

          <span className="result-count">{users.length} users</span>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Email</th>
                <th>Points</th>
                <th>Role</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {users.map(u => (
                <tr key={u.id}>
                  <td>{u.username}</td>
                  <td>{u.email}</td>
                  <td>{u.points ?? 0}</td>

                  <td>
                    <span className={`role-pill ${u.role}`}>
                      {u.role}
                    </span>
                  </td>

                  <td>
                    <select
                      className="role-select"
                      value={u.role}
                      onChange={e => changeRole(u.id, e.target.value)}
                    >
                      <option value="user">User</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel admin-panel">
        <div className="panel-heading">
          <div>
            <h3>
              <Terminal size={18} /> Recent submissions
            </h3>
            <p>Latest Arena activity.</p>
          </div>

          <span className="result-count">
            {submissions.length} records
          </span>
        </div>

        {submissions.length ? (
          submissions.map((s, i) => (
            <div className="issue-item" key={s.id || i}>
              <div className="issue-icon medium">
                <Code2 size={17} />
              </div>

              <div className="issue-content">
                <strong>
                  {s.username || "User"} —{" "}
                  {s.challenge_title || `Challenge ${s.challenge_id}`}
                </strong>

                <p>
                  {s.status || "Pending"} · {s.language || "Python"}
                </p>

                <span>{s.submitted_at || ""}</span>
              </div>

              <span className="severity">
                {s.points_awarded ?? 0} pts
              </span>
            </div>
          ))
        ) : (
          <p className="muted-text">No submissions yet.</p>
        )}
      </div>
    </section>
  );
}

export default App;
