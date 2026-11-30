import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { cerrarSesion } from "../../services/authService";
import BrainLogo from "../BrainLogo";
import "./Navbar.css";

interface NavbarProps {
  subtitle?: string;
  brandTo?: string;
}

function Navbar({ subtitle, brandTo = "/" }: NavbarProps) {
  const { perfil } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const esAdmin = perfil?.rol?.toLowerCase() === "administrador";
  const profileLink = "/perfil";
  const avatarInitial =
    perfil?.nombre?.trim().charAt(0).toUpperCase() || "U";

  const navLinks = esAdmin
    ? [
        { to: "/", label: "Inicio" },
        { to: "/administracion", label: "Panel Admin" },
        { to: "/perfil", label: "Monitoreo de Pacientes" },
      ]
    : [
        { to: "/", label: "Inicio" },
        { to: "/catalogo", label: "Escenarios" },
        { to: "/resultados", label: "Mi progreso" },
      ];

  const isActive = (to: string) => {
    if (to === "/") {
      return location.pathname === "/";
    }
    return location.pathname.startsWith(to);
  };

  const closeMenu = () => setMenuOpen(false);

  const handleLogout = async () => {
    closeMenu();
    try {
      await cerrarSesion();
      navigate("/login");
    } catch (error) {
      console.error("Error cerrando sesión:", error);
    }
  };

  return (
    <header className="app-navbar">
      <div className="app-navbar-bar">
        <Link to={brandTo} className="app-navbar-brand" onClick={closeMenu}>
          <div className="app-navbar-brand-icon">
            <BrainLogo width={34} height={34} />
          </div>
          <div className="app-navbar-brand-text">
            <strong>Increase</strong>
            {subtitle && <small>{subtitle}</small>}
          </div>
        </Link>

        <nav className="app-navbar-links" aria-label="Navegación principal">
          {navLinks.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={isActive(item.to) ? "active" : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="app-navbar-user">
          <div className="app-navbar-user-info">
            <strong>{perfil ? perfil.nombre : "Cargando..."}</strong>
            <span>{perfil ? perfil.rol : "Cargando..."}</span>
          </div>

          <Link
            to={esAdmin ? "/administracion" : profileLink}
            className="app-navbar-avatar"
            aria-label="Ver mi perfil"
          >
            {avatarInitial}
          </Link>
        </div>

        <button
          type="button"
          className={`app-navbar-toggle${menuOpen ? " is-open" : ""}`}
          aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
          aria-expanded={menuOpen}
          aria-controls="mobile-nav-menu"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <span />
          <span />
          <span />
        </button>
      </div>

      {menuOpen && (
        <div id="mobile-nav-menu" className="app-navbar-mobile">
          <nav className="app-navbar-mobile-links" aria-label="Navegación móvil">
            {navLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={isActive(item.to) ? "active" : undefined}
                onClick={closeMenu}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="app-navbar-mobile-user">
            <Link
              to={profileLink}
              className="app-navbar-mobile-profile"
              onClick={closeMenu}
            >
              <div className="app-navbar-avatar">{avatarInitial}</div>
              <div className="app-navbar-mobile-profile-text">
                <strong>{perfil ? perfil.nombre : "Usuario"}</strong>
                <span>{perfil ? perfil.rol : "Participante"}</span>
              </div>
            </Link>

            <button
              type="button"
              className="app-navbar-logout"
              onClick={handleLogout}
            >
              Cerrar sesión
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;
