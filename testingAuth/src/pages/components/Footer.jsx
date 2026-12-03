import "./Footer.css"
function Footer(){
     const copyrightText = `\u00A9 ${new Date().getFullYear()}`;

    return(
        <>
            <div className="footerForLogin">
                <br />
                <hr id="footerHR"/>
            </div>
            <div className="footerForLogin">
                <span>Privacy Policy </span>
                <span>.</span>
                <span>Terms of Service</span>
                <span>.</span>
                <span>Help center</span>
                <p> {copyrightText} Nasarawa State Univeristy , Keffi. TimeTable & Consulation</p>
                {/* might change the to a proper company name later */}
            </div>
        
        </>
    )
}
export default Footer;