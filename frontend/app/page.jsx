"use client";

import { useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export default function Page() {
  const [form, setForm] = useState({ name: "", email: "", age: "", message: "" });
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch(`${API_URL}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, age: Number(form.age) }),
      });
      if (!res.ok) throw new Error(`Backend responded with ${res.status}`);
      const json = await res.json();
      setResult(JSON.stringify(json, null, 2));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fieldStyle = { width: "100%", padding: "0.5rem", marginBottom: "0.75rem", boxSizing: "border-box" };

  return (
    <main>
      <h1>My Test Form</h1>
      <form onSubmit={handleSubmit}>
        <input name="name" placeholder="Name" value={form.name} onChange={handleChange} required style={fieldStyle} />
        <input name="email" type="email" placeholder="Email" value={form.email} onChange={handleChange} required style={fieldStyle} />
        <input name="age" type="number" placeholder="Age" value={form.age} onChange={handleChange} required min={1} max={130} style={fieldStyle} />
        <textarea name="message" placeholder="Message" value={form.message} onChange={handleChange} required rows={4} style={fieldStyle} />
        <button type="submit" disabled={loading}>
          {loading ? "Submitting..." : "Submit"}
        </button>
      </form>

      {error && <p style={{ color: "red" }}>Error: {error}</p>}
      {result && (
        <div>
          <h3>Backend response:</h3>
          <pre style={{ background: "#f4f4f4", padding: "1rem", overflowX: "auto" }}>{result}</pre>
        </div>
      )}
    </main>
  );
}
