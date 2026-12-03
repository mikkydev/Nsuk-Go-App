import "./404page.css"
import { useNavigate } from "react-router-dom";
function NotFoundPage(){
    const ErrorPageToHomepage = useNavigate()
    
    const btnErrorPage =()=>{
        ErrorPageToHomepage("/")
    }
    return(
        <>
            <div className="errorPage">
                <p>404 not found</p>
                <h3> Oops! Page Not Found</h3>
                <p>page your looking for doesn't exist. Click button below to go to the home page.</p>
                <button className="errorButton" onClick={btnErrorPage}> Go to home page</button>
            </div>
        </>
    )
}
export default NotFoundPage;