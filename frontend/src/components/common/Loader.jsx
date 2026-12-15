import './Loader.css';

export function Loader({ text = 'Loading...', fullScreen = false }) {
  return (
    <div className={`loader-wrapper ${fullScreen ? 'loader-fullscreen' : ''}`}>
      <div className="loader-spinner" />
      {text && <p className="loader-text">{text}</p>}
    </div>
  );
}
