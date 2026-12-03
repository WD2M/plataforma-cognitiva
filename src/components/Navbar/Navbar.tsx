import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Activity,
  Compass,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Users,
  X,
} from "lucide-react";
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
        { to: "/", label: "Inicio", icon: Home },
        { to: "/administracion", label: "Panel Admin", icon: LayoutDashboard },
        { to: "/perfil", label: "Monitoreo de Pacientes", icon: Users },
      ]
    : [
        { to: "/", label: "Inicio", icon: Home },
        { to: "/catalogo", label: "Escenarios", icon: Compass },
        { to: "/resultados", label: "Mi progreso", icon: Activity },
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
          {navLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={isActive(item.to) ? "active" : undefined}
              >
                <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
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
          {menuOpen ? (
            <X size={18} strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <Menu size={18} strokeWidth={1.75} aria-hidden="true" />
          )}
        </button>
      </div>

      {menuOpen && (
        <div id="mobile-nav-menu" className="app-navbar-mobile">
          <nav className="app-navbar-mobile-links" aria-label="Navegación móvil">
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={isActive(item.to) ? "active" : undefined}
                  onClick={closeMenu}
                >
                  <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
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
              <LogOut size={18} strokeWidth={1.75} aria-hidden="true" />
              <span>Cerrar sesión</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;
