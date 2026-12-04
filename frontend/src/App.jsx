import StudentDashboard from "./components/StudentDashboard";
import { useEffect, useState } from "react";
import axios from "axios";

const API_URL = "http://127.0.0.1:5000";

// -------------------- TEACHER DASHBOARD --------------------

function TeacherDashboard({ user, onLogout }) {
  const [materials, setMaterials] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [loadingMaterials, setLoadingMaterials] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [quizzes, setQuizzes] = useState([]);
  const [loadingQuizzes, setLoadingQuizzes] = useState(false);
  const [creatingQuiz, setCreatingQuiz] = useState(false);

  const [performance, setPerformance] = useState([]);
  const [loadingPerformance, setLoadingPerformance] = useState(false);

  const [quizTitle, setQuizTitle] = useState("");
  const [quizDescription, setQuizDescription] = useState("");
  const [questions, setQuestions] = useState([
    {
      question: "",
      options: ["", "", "", ""],
      answer_index: 0,
    },
  ]);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const getHeaders = () => ({
    Authorization: `Bearer ${sessionStorage.getItem("access_token")}`,
  });

  // -------------------- STUDY MATERIALS --------------------

  const fetchMaterials = async () => {
    setLoadingMaterials(true);
    setError("");

    try {
      const response = await axios.get(`${API_URL}/api/materials`, {
        headers: getHeaders(),
      });

      setMaterials(response.data.materials || []);
    } catch (err) {
      setError(err.response?.data?.msg || "Could not load study materials");
    } finally {
      setLoadingMaterials(false);
    }
  };

  // -------------------- QUIZ MANAGEMENT --------------------

  const fetchQuizzes = async () => {
    setLoadingQuizzes(true);

    try {
      const response = await axios.get(`${API_URL}/api/quizzes`, {
        headers: getHeaders(),
      });

      setQuizzes(response.data.quizzes || []);
    } catch (err) {
      setError(err.response?.data?.msg || "Could not load quizzes");
    } finally {
      setLoadingQuizzes(false);
    }
  };

  // -------------------- STUDENT PERFORMANCE --------------------

  const fetchPerformance = async () => {
    setLoadingPerformance(true);
    setError("");

    try {
      const response = await axios.get(
        `${API_URL}/api/teacher/performance`,
        {
          headers: getHeaders(),
        }
      );

      setPerformance(response.data.attempts || []);
    } catch (err) {
      setError(
        err.response?.data?.msg || "Could not load student performance"
      );
    } finally {
      setLoadingPerformance(false);
    }
  };

  // Load dashboard data
  useEffect(() => {
    fetchMaterials();
    fetchQuizzes();
    fetchPerformance();
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();

    if (!selectedFile) {
      setError("Please select a PDF file first.");
      return;
    }

    if (!selectedFile.name.toLowerCase().endsWith(".pdf")) {
      setError("Only PDF files are allowed.");
      return;
    }

    const formData = new FormData();
    formData.append("file", selectedFile);

    setUploading(true);
    setMessage("");
    setError("");

    try {
      const response = await axios.post(
        `${API_URL}/api/materials`,
        formData,
        { headers: getHeaders() }
      );

      setMessage(response.data.message);
      setSelectedFile(null);
      e.target.reset();

      await fetchMaterials();
    } catch (err) {
      setError(err.response?.data?.msg || "Study material upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (material) => {
    setError("");
    setMessage("");

    try {
      const response = await axios.get(
        `${API_URL}/api/materials/${material.id}/download`,
        {
          headers: getHeaders(),
          responseType: "blob",
        }
      );

      const fileURL = window.URL.createObjectURL(
        new Blob([response.data], { type: "application/pdf" })
      );

      const link = document.createElement("a");
      link.href = fileURL;
      link.download = material.filename;
      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(fileURL);
    } catch (err) {
      setError("Could not download the PDF.");
    }
  };

  const handleDelete = async (materialId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this study material?"
    );

    if (!confirmed) return;

    setError("");
    setMessage("");

    try {
      const response = await axios.delete(
        `${API_URL}/api/materials/${materialId}`,
        { headers: getHeaders() }
      );

      setMessage(response.data.message);
      await fetchMaterials();
    } catch (err) {
      setError(
        err.response?.data?.msg || "Could not delete study material"
      );
    }
  };

  // -------------------- QUIZ FORM FUNCTIONS --------------------

  const addQuestion = () => {
    setQuestions((previous) => [
      ...previous,
      {
        question: "",
        options: ["", "", "", ""],
        answer_index: 0,
      },
    ]);
  };

  const removeQuestion = (questionIndex) => {
    if (questions.length === 1) {
      setError("A quiz must have at least one question.");
      return;
    }

    setQuestions((previous) =>
      previous.filter((_, index) => index !== questionIndex)
    );

    setError("");
  };

  const updateQuestion = (questionIndex, value) => {
    setQuestions((previous) =>
      previous.map((question, index) =>
        index === questionIndex
          ? { ...question, question: value }
          : question
      )
    );
  };

  const updateOption = (questionIndex, optionIndex, value) => {
    setQuestions((previous) =>
      previous.map((question, index) => {
        if (index !== questionIndex) return question;

        const updatedOptions = [...question.options];
        updatedOptions[optionIndex] = value;

        return { ...question, options: updatedOptions };
      })
    );
  };

  const updateCorrectAnswer = (questionIndex, answerIndex) => {
    setQuestions((previous) =>
      previous.map((question, index) =>
        index === questionIndex
          ? { ...question, answer_index: answerIndex }
          : question
      )
    );
  };

  const handleCreateQuiz = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    if (!quizTitle.trim()) {
      setError("Please enter a quiz title.");
      return;
    }

    for (let i = 0; i < questions.length; i++) {
      if (!questions[i].question.trim()) {
        setError(`Please enter question ${i + 1}.`);
        return;
      }

      if (questions[i].options.some((option) => !option.trim())) {
        setError(`Please fill all four options for question ${i + 1}.`);
        return;
      }
    }

    const quizData = {
      title: quizTitle.trim(),
      description: quizDescription.trim(),
      questions: questions.map((question) => ({
        question: question.question.trim(),
        options: question.options.map((option) => option.trim()),
        answer_index: question.answer_index,
      })),
    };

    setCreatingQuiz(true);

    try {
      const response = await axios.post(
        `${API_URL}/api/quizzes`,
        quizData,
        { headers: getHeaders() }
      );

      setMessage(response.data.message);
      setQuizTitle("");
      setQuizDescription("");

      setQuestions([
        {
          question: "",
          options: ["", "", "", ""],
          answer_index: 0,
        },
      ]);

      await fetchQuizzes();
    } catch (err) {
      setError(err.response?.data?.msg || "Could not create quiz.");
    } finally {
      setCreatingQuiz(false);
    }
  };

  // -------------------- TEACHER DASHBOARD UI --------------------

  return (
    <div style={styles.teacherContainer}>
      <div style={styles.teacherHeader}>
        <div>
          <h1 style={styles.teacherTitle}>Teacher Dashboard</h1>
          <p style={styles.teacherSubtitle}>
            Welcome back, {user.name}!
          </p>
        </div>

        <button onClick={onLogout} style={styles.logoutButton}>
          Logout
        </button>
      </div>

      <div style={styles.teacherCard}>
        <h2>Welcome to AI Study Assistant</h2>
        <p>
          You are logged in as a teacher. Manage study materials and
          create quizzes for your students.
        </p>
      </div>

      {message && <p style={styles.successMessage}>{message}</p>}
      {error && <p style={styles.errorMessage}>{error}</p>}

      {/* STUDY MATERIALS */}

      <div style={styles.sectionCard}>
        <h2 style={styles.sectionTitle}>Study Materials</h2>

        <p style={styles.sectionDescription}>
          Upload and manage PDF learning materials for your students.
        </p>

        <form onSubmit={handleUpload} style={styles.uploadForm}>
          <input
            type="file"
            accept=".pdf,application/pdf"
            onChange={(e) => {
              setSelectedFile(e.target.files[0] || null);
              setError("");
            }}
            style={styles.fileInput}
          />

          <button
            type="submit"
            disabled={uploading}
            style={styles.uploadButton}
          >
            {uploading ? "Uploading..." : "Upload PDF"}
          </button>
        </form>

        <div style={styles.materialHeader}>
          <h3>Uploaded Materials</h3>

          <button
            type="button"
            onClick={fetchMaterials}
            style={styles.refreshButton}
          >
            Refresh
          </button>
        </div>

        {loadingMaterials ? (
          <p>Loading materials...</p>
        ) : materials.length === 0 ? (
          <p style={styles.emptyMessage}>
            No study materials uploaded yet.
          </p>
        ) : (
          <div style={styles.materialList}>
            {materials.map((material) => (
              <div key={material.id} style={styles.materialItem}>
                <div style={styles.materialInfo}>
                  <strong>{material.filename}</strong>

                  <small>
                    Uploaded:{" "}
                    {new Date(material.uploaded_at).toLocaleString()}
                  </small>
                </div>

                <div style={styles.materialActions}>
                  <button
                    type="button"
                    onClick={() => handleDownload(material)}
                    style={styles.downloadButton}
                  >
                    Download
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(material.id)}
                    style={styles.deleteButton}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* CREATE QUIZ */}

      <div style={styles.sectionCard}>
        <h2 style={styles.sectionTitle}>Create Quiz</h2>

        <p style={styles.sectionDescription}>
          Create questions and select the correct answer for each question.
        </p>

        <form onSubmit={handleCreateQuiz}>
          <div style={styles.quizField}>
            <label style={styles.fieldLabel}>Quiz Title</label>

            <input
              type="text"
              value={quizTitle}
              onChange={(e) => setQuizTitle(e.target.value)}
              placeholder="Example: Python Basics Quiz"
              maxLength={200}
              required
              style={styles.quizInput}
            />
          </div>

          <div style={styles.quizField}>
            <label style={styles.fieldLabel}>Description</label>

            <textarea
              value={quizDescription}
              onChange={(e) => setQuizDescription(e.target.value)}
              placeholder="Enter quiz description"
              rows={3}
              style={styles.quizTextarea}
            />
          </div>

          {questions.map((question, questionIndex) => (
            <div key={questionIndex} style={styles.questionCard}>
              <div style={styles.questionHeader}>
                <h3>Question {questionIndex + 1}</h3>

                <button
                  type="button"
                  onClick={() => removeQuestion(questionIndex)}
                  style={styles.removeQuestionButton}
                >
                  Remove
                </button>
              </div>

              <input
                type="text"
                value={question.question}
                onChange={(e) =>
                  updateQuestion(questionIndex, e.target.value)
                }
                placeholder="Enter your question"
                style={styles.quizInput}
                required
              />

              <p style={styles.correctAnswerHint}>
                Enter four options and select the correct answer.
              </p>

              {question.options.map((option, optionIndex) => (
                <div key={optionIndex} style={styles.optionRow}>
                  <input
                    type="radio"
                    name={`correct-answer-${questionIndex}`}
                    checked={question.answer_index === optionIndex}
                    onChange={() =>
                      updateCorrectAnswer(questionIndex, optionIndex)
                    }
                  />

                  <input
                    type="text"
                    value={option}
                    onChange={(e) =>
                      updateOption(
                        questionIndex,
                        optionIndex,
                        e.target.value
                      )
                    }
                    placeholder={`Option ${optionIndex + 1}`}
                    style={styles.optionInput}
                    required
                  />

                  <span style={styles.optionLabel}>
                    {optionIndex === question.answer_index
                      ? "Correct answer"
                      : ""}
                  </span>
                </div>
              ))}
            </div>
          ))}

          <div style={styles.quizActions}>
            <button
              type="button"
              onClick={addQuestion}
              style={styles.addQuestionButton}
            >
              + Add Question
            </button>

            <button
              type="submit"
              disabled={creatingQuiz}
              style={styles.createQuizButton}
            >
              {creatingQuiz ? "Creating Quiz..." : "Create Quiz"}
            </button>
          </div>
        </form>
      </div>

      {/* MANAGE QUIZZES */}

      <div style={styles.sectionCard}>
        <div style={styles.materialHeader}>
          <div>
            <h2 style={styles.sectionTitle}>Manage Quizzes</h2>

            <p style={styles.sectionDescription}>
              View quizzes available to your students.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchQuizzes}
            style={styles.refreshButton}
          >
            Refresh
          </button>
        </div>

        {loadingQuizzes ? (
          <p>Loading quizzes...</p>
        ) : quizzes.length === 0 ? (
          <p style={styles.emptyMessage}>
            No quizzes created yet. Create your first quiz above.
          </p>
        ) : (
          <div style={styles.materialList}>
            {quizzes.map((quiz) => (
              <div key={quiz.id} style={styles.quizListItem}>
                <div style={styles.materialInfo}>
                  <strong>{quiz.title}</strong>

                  <span>{quiz.description || "No description"}</span>

                  <small>
                    Questions: {quiz.question_count}
                  </small>

                  <small>
                    Created:{" "}
                    {new Date(quiz.created_at).toLocaleString()}
                  </small>
                </div>

                <span style={styles.quizStatus}>Available</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* STUDENT PERFORMANCE */}

      <div style={styles.sectionCard}>
        <div style={styles.materialHeader}>
          <div>
            <h2 style={styles.sectionTitle}>Student Performance</h2>

            <p style={styles.sectionDescription}>
              Monitor quiz results and track your students' progress.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchPerformance}
            style={styles.refreshButton}
          >
            Refresh
          </button>
        </div>

        {loadingPerformance ? (
          <p>Loading student performance...</p>
        ) : performance.length === 0 ? (
          <p style={styles.emptyMessage}>
            No quiz attempts available yet.
          </p>
        ) : (
          <div style={styles.performanceWrapper}>
            <table style={styles.performanceTable}>
              <thead>
                <tr>
                  <th style={styles.performanceTh}>Student</th>
                  <th style={styles.performanceTh}>Quiz</th>
                  <th style={styles.performanceTh}>Score</th>
                  <th style={styles.performanceTh}>Percentage</th>
                  <th style={styles.performanceTh}>Attempted At</th>
                </tr>
              </thead>

              <tbody>
                {performance.map((attempt) => (
                  <tr key={attempt.id}>
                    <td style={styles.performanceTd}>
                      <strong>{attempt.student_name}</strong>
                      <br />
                      <small>{attempt.student_email}</small>
                    </td>

                    <td style={styles.performanceTd}>
                      {attempt.quiz_title}
                    </td>

                    <td style={styles.performanceTd}>
                      {attempt.score} / {attempt.total_questions}
                    </td>

                    <td style={styles.performanceTd}>
                      <span
                        style={{
                          ...styles.performancePercentage,
                          background:
                            attempt.percentage >= 50
                              ? "#dcfce7"
                              : "#fee2e2",
                          color:
                            attempt.percentage >= 50
                              ? "#166534"
                              : "#b91c1c",
                        }}
                      >
                        {attempt.percentage}%
                      </span>
                    </td>

                    <td style={styles.performanceTd}>
                      {new Date(attempt.attempted_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* PROFILE */}

      <div style={styles.profileCard}>
        <h3>My Profile</h3>
        <p><strong>Name:</strong> {user.name}</p>
        <p><strong>Email:</strong> {user.email}</p>
        <p><strong>Role:</strong> {user.role}</p>
      </div>
    </div>
  );
}


// -------------------- MAIN APPLICATION --------------------

function App() {
  const [status, setStatus] = useState("Checking...");
  const [activeForm, setActiveForm] = useState("login");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [loggedInUser, setLoggedInUser] = useState(null);

  const [name, setName] = useState("");
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  useEffect(() => {
    axios
      .get(`${API_URL}/api/health`)
      .then((response) => {
        setStatus(response.data.message);
      })
      .catch(() => {
        setStatus("Backend connection failed");
      });

    const token = sessionStorage.getItem("access_token");

    if (token) {
      axios
        .get(`${API_URL}/api/profile`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })
        .then((response) => {
          setLoggedInUser(response.data.user);
        })
        .catch(() => {
          sessionStorage.removeItem("access_token");
          setLoggedInUser(null);
        });
    }
  }, []);

  // Student Registration
  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const response = await axios.post(`${API_URL}/api/register`, {
        name,
        email: registerEmail,
        password: registerPassword,
      });

      setMessage(response.data.message);
      setLoginEmail(registerEmail);

      setName("");
      setRegisterEmail("");
      setRegisterPassword("");

      setActiveForm("login");
    } catch (error) {
      setMessage(error.response?.data?.msg || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  // Login with JWT
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const response = await axios.post(`${API_URL}/api/login`, {
        email: loginEmail,
        password: loginPassword,
      });

      const token = response.data.access_token;

      sessionStorage.setItem("access_token", token);

      const profileResponse = await axios.get(
        `${API_URL}/api/profile`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setLoggedInUser(profileResponse.data.user);
      setLoginPassword("");
      setMessage("");
    } catch (error) {
      sessionStorage.removeItem("access_token");
      setMessage(error.response?.data?.msg || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  // Logout
  const handleLogout = () => {
    sessionStorage.removeItem("access_token");

    setLoggedInUser(null);
    setLoginEmail("");
    setLoginPassword("");
    setMessage("You have logged out successfully.");
    setActiveForm("login");
  };

  // Role-based dashboard navigation
  if (loggedInUser) {
    if (loggedInUser.role === "student") {
      return (
        <StudentDashboard
          user={loggedInUser}
          onLogout={handleLogout}
        />
      );
    }

    if (loggedInUser.role === "teacher") {
      return (
        <TeacherDashboard
          user={loggedInUser}
          onLogout={handleLogout}
        />
      );
    }

    if (loggedInUser.role === "admin") {
      return (
        <div style={styles.teacherContainer}>
          <h1>Admin Dashboard</h1>
          <p>Welcome, {loggedInUser.name}!</p>
          <button onClick={handleLogout} style={styles.logoutButton}>
            Logout
          </button>
        </div>
      );
    }
  }

  // Login and Registration Page
  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h1 style={styles.heading}>AI Study Assistant</h1>

        <p style={styles.status}>
          Backend: {status}
        </p>

        <h2 style={styles.formHeading}>
          {activeForm === "login" ? "Login" : "Create Account"}
        </h2>

        <p style={styles.subtitle}>
          {activeForm === "login"
            ? "Login to continue your learning journey."
            : "Register to get started with AI Study Assistant."}
        </p>

        <div style={styles.tabs}>
          <button
            type="button"
            onClick={() => {
              setActiveForm("login");
              setMessage("");
            }}
            style={{
              ...styles.tab,
              ...(activeForm === "login" ? styles.activeTab : {}),
            }}
          >
            Login
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveForm("register");
              setMessage("");
            }}
            style={{
              ...styles.tab,
              ...(activeForm === "register" ? styles.activeTab : {}),
            }}
          >
            Register
          </button>
        </div>

        {activeForm === "register" && (
          <form onSubmit={handleRegister} style={styles.form}>
            <input
              type="text"
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={100}
              required
              style={styles.input}
            />

            <input
              type="email"
              placeholder="Email Address"
              value={registerEmail}
              onChange={(e) => setRegisterEmail(e.target.value)}
              maxLength={120}
              required
              style={styles.input}
            />

            <input
              type="password"
              placeholder="Password (minimum 8 characters)"
              value={registerPassword}
              onChange={(e) => setRegisterPassword(e.target.value)}
              minLength={8}
              required
              style={styles.input}
            />

            <button type="submit" disabled={loading} style={styles.button}>
              {loading ? "Registering..." : "Create Account"}
            </button>
          </form>
        )}

        {activeForm === "login" && (
          <form onSubmit={handleLogin} style={styles.form}>
            <input
              type="email"
              placeholder="Email Address"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              required
              style={styles.input}
            />

            <input
              type="password"
              placeholder="Password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              required
              style={styles.input}
            />

            <button type="submit" disabled={loading} style={styles.button}>
              {loading ? "Logging in..." : "Login"}
            </button>
          </form>
        )}

        {message && (
          <p style={styles.message} role="status">
            {message}
          </p>
        )}

        <p style={styles.footer}>
          AI Study Assistant | Student and Teacher Portal
        </p>
      </div>
    </div>
  );
}


// -------------------- APPLICATION STYLING --------------------

const styles = {
  container: {
    minHeight: "100vh",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    background: "#f1f5f9",
    fontFamily: "Arial, sans-serif",
    padding: "20px",
  },

  card: {
    background: "#ffffff",
    width: "100%",
    maxWidth: "420px",
    padding: "35px 30px",
    borderRadius: "14px",
    boxShadow: "0 8px 30px rgba(0,0,0,0.08)",
    boxSizing: "border-box",
  },

  heading: {
    textAlign: "center",
    color: "#2563eb",
    fontSize: "30px",
    fontWeight: "700",
    marginBottom: "10px",
    lineHeight: "1.3",
  },

  status: {
    textAlign: "center",
    color: "#64748b",
    fontSize: "13px",
    marginBottom: "28px",
  },

  formHeading: {
    textAlign: "center",
    color: "#1e293b",
    fontSize: "24px",
    fontWeight: "600",
    marginBottom: "12px",
  },

  subtitle: {
    textAlign: "center",
    color: "#64748b",
    fontSize: "14px",
    marginBottom: "22px",
  },

  tabs: {
    display: "flex",
    gap: "10px",
    marginBottom: "22px",
  },

  tab: {
    flex: 1,
    padding: "12px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    background: "#ffffff",
    color: "#334155",
    cursor: "pointer",
    fontSize: "15px",
    fontWeight: "500",
  },

  activeTab: {
    background: "#2563eb",
    color: "#ffffff",
    borderColor: "#2563eb",
  },

  form: {
    display: "flex",
    flexDirection: "column",
    gap: "15px",
  },

  input: {
    width: "100%",
    height: "48px",
    padding: "12px 14px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    fontSize: "14px",
    outline: "none",
    boxSizing: "border-box",
    background: "#ffffff",
    color: "#1e293b",
  },

  button: {
    width: "100%",
    padding: "14px",
    background: "#2563eb",
    color: "#ffffff",
    border: "none",
    borderRadius: "7px",
    cursor: "pointer",
    fontSize: "15px",
    fontWeight: "600",
    marginTop: "5px",
  },

  message: {
    textAlign: "center",
    color: "#15803d",
    marginTop: "18px",
    fontSize: "14px",
  },

  footer: {
    textAlign: "center",
    color: "#94a3b8",
    fontSize: "12px",
    marginTop: "28px",
  },

  teacherContainer: {
    minHeight: "100vh",
    background: "#f1f5f9",
    padding: "30px",
    fontFamily: "Arial, sans-serif",
    boxSizing: "border-box",
  },

  teacherHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "15px",
    marginBottom: "30px",
  },

  teacherTitle: {
    color: "#1e293b",
    margin: "0 0 8px",
  },

  teacherSubtitle: {
    color: "#64748b",
    margin: 0,
  },

  logoutButton: {
    background: "#dc2626",
    color: "#ffffff",
    border: "none",
    borderRadius: "7px",
    padding: "12px 22px",
    cursor: "pointer",
    fontWeight: "600",
  },

  teacherCard: {
    background: "#ffffff",
    padding: "25px",
    borderRadius: "12px",
    marginBottom: "25px",
    boxShadow: "0 4px 15px rgba(0,0,0,0.05)",
  },

  sectionCard: {
    background: "#ffffff",
    padding: "25px",
    borderRadius: "12px",
    marginBottom: "25px",
    boxShadow: "0 4px 15px rgba(0,0,0,0.05)",
  },

  sectionTitle: {
    color: "#1e293b",
    marginTop: 0,
  },

  sectionDescription: {
    color: "#64748b",
  },

  uploadForm: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "12px",
    margin: "20px 0",
  },

  fileInput: {
    flex: 1,
    minWidth: "220px",
    padding: "10px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
  },

  uploadButton: {
    background: "#2563eb",
    color: "#ffffff",
    padding: "12px 20px",
    border: "none",
    borderRadius: "7px",
    cursor: "pointer",
    fontWeight: "600",
  },

  successMessage: {
    color: "#15803d",
    fontSize: "14px",
    marginBottom: "15px",
  },

  errorMessage: {
    color: "#dc2626",
    fontSize: "14px",
    marginBottom: "15px",
  },

  materialHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "10px",
    marginTop: "25px",
    marginBottom: "15px",
  },

  refreshButton: {
    background: "#e2e8f0",
    color: "#1e293b",
    padding: "9px 15px",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
  },

  emptyMessage: {
    color: "#64748b",
    padding: "15px 0",
  },

  materialList: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
  },

  materialItem: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "15px",
    padding: "15px",
    border: "1px solid #e2e8f0",
    borderRadius: "8px",
  },

  materialInfo: {
    display: "flex",
    flexDirection: "column",
    gap: "7px",
    color: "#1e293b",
    overflowWrap: "anywhere",
  },

  materialActions: {
    display: "flex",
    gap: "8px",
  },

  downloadButton: {
    background: "#2563eb",
    color: "#ffffff",
    border: "none",
    borderRadius: "6px",
    padding: "9px 13px",
    cursor: "pointer",
  },

  deleteButton: {
    background: "#dc2626",
    color: "#ffffff",
    border: "none",
    borderRadius: "6px",
    padding: "9px 13px",
    cursor: "pointer",
  },

  quizField: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    marginBottom: "18px",
  },

  fieldLabel: {
    color: "#334155",
    fontWeight: "600",
    fontSize: "14px",
  },

  quizInput: {
    width: "100%",
    padding: "12px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    fontSize: "14px",
    boxSizing: "border-box",
    outline: "none",
    background: "#ffffff",
    color: "#1e293b",
  },

  quizTextarea: {
    width: "100%",
    padding: "12px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    fontSize: "14px",
    boxSizing: "border-box",
    resize: "vertical",
    fontFamily: "Arial, sans-serif",
    background: "#ffffff",
    color: "#1e293b",
  },

  questionCard: {
    border: "1px solid #cbd5e1",
    borderRadius: "9px",
    padding: "18px",
    marginTop: "20px",
    background: "#f8fafc",
  },

  questionHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "10px",
    marginBottom: "15px",
  },

  removeQuestionButton: {
    background: "#fee2e2",
    color: "#b91c1c",
    border: "none",
    borderRadius: "6px",
    padding: "8px 12px",
    cursor: "pointer",
  },

  correctAnswerHint: {
    color: "#64748b",
    fontSize: "13px",
    margin: "15px 0 10px",
  },

  optionRow: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    marginBottom: "10px",
  },

  optionInput: {
    flex: 1,
    minWidth: 0,
    padding: "10px",
    border: "1px solid #cbd5e1",
    borderRadius: "6px",
    fontSize: "14px",
    background: "#ffffff",
    color: "#1e293b",
  },

  optionLabel: {
    color: "#15803d",
    fontSize: "12px",
    minWidth: "90px",
  },

  quizActions: {
    display: "flex",
    flexWrap: "wrap",
    gap: "12px",
    marginTop: "22px",
  },

  addQuestionButton: {
    background: "#e2e8f0",
    color: "#1e293b",
    border: "none",
    borderRadius: "7px",
    padding: "12px 18px",
    cursor: "pointer",
    fontWeight: "600",
  },

  createQuizButton: {
    background: "#2563eb",
    color: "#ffffff",
    border: "none",
    borderRadius: "7px",
    padding: "12px 22px",
    cursor: "pointer",
    fontWeight: "600",
  },

  quizListItem: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "15px",
    padding: "16px",
    border: "1px solid #e2e8f0",
    borderRadius: "8px",
  },

  quizStatus: {
    background: "#dcfce7",
    color: "#166534",
    padding: "7px 12px",
    borderRadius: "20px",
    fontSize: "12px",
    fontWeight: "600",
  },

  performanceWrapper: {
    width: "100%",
    overflowX: "auto",
    marginTop: "15px",
  },

  performanceTable: {
    width: "100%",
    borderCollapse: "collapse",
    minWidth: "750px",
    textAlign: "left",
  },

  performanceTh: {
    background: "#f1f5f9",
    color: "#334155",
    padding: "14px",
    borderBottom: "1px solid #cbd5e1",
    fontSize: "14px",
    whiteSpace: "nowrap",
  },

  performanceTd: {
    padding: "14px",
    borderBottom: "1px solid #e2e8f0",
    color: "#334155",
    fontSize: "14px",
    verticalAlign: "middle",
  },

  performancePercentage: {
    padding: "6px 10px",
    borderRadius: "20px",
    fontWeight: "600",
    fontSize: "13px",
    display: "inline-block",
  },

  profileCard: {
    background: "#ffffff",
    padding: "25px",
    borderRadius: "12px",
    boxShadow: "0 4px 15px rgba(0,0,0,0.05)",
  },
};

export default App;