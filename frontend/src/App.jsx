
import { useEffect, useState } from "react";
import axios from "axios";

const API_URL = "http://127.0.0.1:5000";

function App() {
  const [status, setStatus] = useState("Checking...");
  const [activeForm, setActiveForm] = useState("login");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [loggedInUser, setLoggedInUser] = useState(null);

  // Registration fields
  const [name, setName] = useState("");
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");

  // Login fields
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Check backend and restore login session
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
      setMessage(
        error.response?.data?.message || "Registration failed"
      );
    } finally {
      setLoading(false);
    }
  };

  // Student Login with JWT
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

      // Save JWT token in session storage
      sessionStorage.setItem("access_token", token);

      // Get student profile using JWT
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

      setMessage(
        error.response?.data?.message || "Login failed"
      );
    } finally {
      setLoading(false);
    }
  };

  // Student Logout
  const handleLogout = () => {
    sessionStorage.removeItem("access_token");

    setLoggedInUser(null);
    setLoginEmail("");
    setLoginPassword("");
    setMessage("You have logged out successfully.");
    setActiveForm("login");
  };

  // Logged-in Dashboard
  if (loggedInUser) {
    return (
      <div style={styles.container}>
        <div style={styles.card}>
          <h1 style={styles.heading}>AI Study Assistant</h1>

          <h2 style={styles.formHeading}>
            Welcome, {loggedInUser.name}!
          </h2>

          <p style={styles.dashboardText}>
            You are successfully logged in.
          </p>

          <p style={styles.dashboardText}>
            <strong>Email:</strong> {loggedInUser.email}
          </p>

          <p style={styles.dashboardText}>
            <strong>Role:</strong> {loggedInUser.role}
          </p>

          <button onClick={handleLogout} style={styles.button}>
            Logout
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h1 style={styles.heading}>AI Study Assistant</h1>

        <p style={styles.status}>
          Backend: {status}
        </p>

        <h2 style={styles.formHeading}>
          {activeForm === "login" ? "Student Login" : "Create Account"}
        </h2>

        <p style={styles.subtitle}>
          {activeForm === "login"
            ? "Login to continue your learning journey."
            : "Register to get started with AI Study Assistant."}
        </p>

        {/* Switch between Login and Register */}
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

        {/* Registration Form */}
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

        {/* Login Form */}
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
          AI Study Assistant | Student Portal
        </p>
      </div>
    </div>
  );
}

// Application styling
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

  dashboardText: {
    textAlign: "center",
    color: "#64748b",
    fontSize: "15px",
    marginBottom: "12px",
  },

  footer: {
    textAlign: "center",
    color: "#94a3b8",
    fontSize: "12px",
    marginTop: "28px",
  },
};

export default App;
