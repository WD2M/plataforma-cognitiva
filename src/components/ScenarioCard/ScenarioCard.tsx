import { Link } from "react-router-dom";
import { ArrowRight, Layers } from "lucide-react";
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
  return (
    <article className="scenario-card">
      <div className="scenario-image">
        <img
          src={scenario.image}
          alt={scenario.title}
          loading="lazy"
        />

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
