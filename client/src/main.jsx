import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './index.css';

class Boundary extends React.Component {
  state = { err: null };
  static getDerivedStateFromError(err) { return { err }; }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <div className="mx-auto max-w-md p-8">
        <h1 className="font-display text-2xl font-extrabold">Something broke</h1>
        <p className="mt-2 text-slate-700">{this.state.err.message}</p>
        <button className="mt-4 rounded-md bg-forest px-4 py-2 text-white" onClick={() => location.reload()}>Reload SkillSprout</button>
      </div>
    );
  }
}
createRoot(document.getElementById('root')).render(<Boundary><App /></Boundary>);
