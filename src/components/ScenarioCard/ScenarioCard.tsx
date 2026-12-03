import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Layers } from "lucide-react";
import BrainLogo from "../BrainLogo";
import "./ScanarioCard.css";

interface Scenario {
  id: string;
  title: string;
  description: string;
  category: string;
  image: string;
  url: string;
}

interface ScenarioCardProps {
  scenario: Scenario;
}

function ScenarioCard({ scenario }: ScenarioCardProps) {
  const [imgError, setImgError] = useState(false);
  const imageSrc = scenario.image?.trim();
  const showFallback = !imageSrc || imgError;

  return (
    <article className="scenario-card">
      <div className="scenario-image">
        {showFallback ? (
          <div className="scenario-cover-fallback" aria-hidden="true">
            <div className="scenario-cover-grid" />
            <div className="scenario-cover-emblem">
              <BrainLogo width={52} height={52} variant="white" />
              <span className="scenario-cover-label">{scenario.category}</span>
            </div>
          </div>
        ) : (
          <img
            src={imageSrc}
            alt={scenario.title}
            loading="lazy"
            onError={() => setImgError(true)}
          />
        )}

        <span className="scenario-category">
          <Layers size={14} strokeWidth={1.75} aria-hidden="true" />
          <span>{scenario.category}</span>
        </span>
      </div>

      <div className="scenario-content">
        <h2>{scenario.title}</h2>

        <p>{scenario.description}</p>

        <Link
          to={scenario.url || `/escenario/${scenario.id}`}
          className="scenario-button"
        >
          <span>Iniciar escenario</span>
          <ArrowRight size={18} strokeWidth={1.75} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

export default ScenarioCard;
