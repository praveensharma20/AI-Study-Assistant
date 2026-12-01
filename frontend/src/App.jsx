
import { useEffect, useState } from "react";
import axios from "axios";

function App() {
  const [message, setMessage] = useState("Connecting...");
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    axios
      .get("http://127.0.0.1:5000/api/health")
      .then((response) => {
        setMessage(response.data.message);
        setStatus("success");
      })
      .catch((error) => {
        console.error(error);
        setMessage("Unable to connect to Flask backend");
        setStatus("error");
      });
  }, []);

  return (
    <div style={{ padding: "40px", fontFamily: "Arial" }}>
      <h1>AI Study Assistant</h1>

      <h2>Frontend and Backend Connection</h2>

      <p>{message}</p>

      <p>
        Connection Status: {status}
      </p>
    </div>
  );
}

export default App;
