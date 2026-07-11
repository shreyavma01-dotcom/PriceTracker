import amazonLogo from "../assets/logos/amazon-logo-amazon-icon-transparent-free-png.webp";
import flipkartLogo from "../assets/logos/flipkart-logo.jpg";
import cromaLogo from "../assets/logos/croma.png";

const LOGOS = {
  amazon: amazonLogo,
  flipkart: flipkartLogo,
  croma: cromaLogo,
};

export default function StoreLogo({ store, size = 16, label }) {
  const src = LOGOS[store];
  if (!src) return null;

  return (
    <span className={`store-logo-badge store-${store}`}>
      <img
        src={src}
        alt={store}
        style={{ height: size, width: "auto", maxWidth: 80, objectFit: "contain" }}
      />
      {label && <span className="store-logo-label">{label}</span>}
    </span>
  );
}
