import React from "react";

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("StudyCircle render error:", error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <main className="error-screen">
          <div className="error-card">
            <div className="brand"><span className="brand-mark">S</span> StudyCircle</div>
            <h1>पेज लोड नहीं हो पाया</h1>
            <p>ऐप में एक त्रुटि आई है। नीचे दिया संदेश सहायता के लिए उपयोगी होगा।</p>
            <pre>{String(this.state.error.message || this.state.error)}</pre>
            <button className="primary-button" onClick={() => window.location.reload()}>
              Reload Website
            </button>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}
