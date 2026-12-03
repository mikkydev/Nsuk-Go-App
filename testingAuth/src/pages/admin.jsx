import { useState } from "react";
import { useNavigate } from "react-router-dom";

function SuperAdmin(){
    // finding  a way the admin can be authenticated , like login in before seeing the dashboard
    // the later we can refactor the code and add the admin credentials to the login page.
    // admin doesn't have to create an account , finding a way to create admin logs with out signing up 
    const styles = {
        margin:"auto",
        borderRadius: "5px",
        border:"1px solid black ",
        // backgroundColor:"lightgreen",
        padding:"60px",
        width:"250px",
    }

    const [isAdmin,setAdmin] = useState("")
    return(
        <>
            <div className="adminLogsIn" style={styles}>

                <label htmlFor="AdminEmail">Email:</label>
                <input type="text" id="AdminEmail" required placeholder=" email"/>
                <br />
                <label htmlFor="AdminPassword">Password:</label>
                <input type="text" id="AdminPassword"  required />

                <button onClick={()=>alert("this is working: going to the admin page")} >Submit</button>
            </div>
        </>
    )
}
export default SuperAdmin;