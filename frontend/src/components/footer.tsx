export function Footer() {
  return (
    <footer className="site-footer">
      <div><strong>KathaFit</strong><p>Thoughtful Nepali fashion, with less guesswork.</p></div>
      <div className="footer-links"><span>Fit guide</span><span>Delivery & returns</span><span>Privacy</span></div>
      <small>© {new Date().getFullYear()} KathaFit</small>
    </footer>
  );
}
