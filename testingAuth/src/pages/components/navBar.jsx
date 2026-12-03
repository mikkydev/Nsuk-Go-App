import { Link } from "react-router-dom";
import { useState } from "react";
import "./navBar.css";
import nsukBrand from "../../assets/nsukbrand.png"
function NavigationBar() {
    const [menuOpen, setMenuOpen] = useState(false);
    const closeMenu = () => setMenuOpen(false);

    return (
        <>
            <div className="subContainer">
                <img src={nsukBrand} alt="logo" id="logopics" />
                <span><Link to={"/"} id="logo">Nsuk Go</Link></span>

                <button
                    className="menuBtn"
                    onClick={() => setMenuOpen(!menuOpen)}
                    aria-label="Toggle menu"
                    aria-expanded={menuOpen}
                >
                    {menuOpen ? "✕" : "☰"}
                </button>

                <div className={`navContainer ${menuOpen ? "open" : ""}`}>
                    <nav>
                        <ul className="links">
                            <li className="list"><Link to="/" className="anchor" onClick={closeMenu}>Home</Link></li>
                            <li className="list"><Link to="/feature" className="anchor" onClick={closeMenu}>Feature</Link></li>
                            <li className="list"><Link to="/about" className="anchor" onClick={closeMenu}>About</Link></li>
                            <li className="list"><Link to="/service" className="anchor" onClick={closeMenu}>Service</Link></li>
                        </ul>
                        <div className="navlogin_signUp">
                            <Link to={"/Login"} className="navLogin">Login</Link>
                            <Link to={"/signup"} className="navSign_Up">Sign Up</Link>
                        </div>
                    </nav>
                </div>
            </div>
            {/* <hr /> */}
        </>
    );
}

export default NavigationBar;