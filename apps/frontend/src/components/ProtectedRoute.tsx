import { useLocation, Outlet, Navigate } from "react-router-dom";

export function ProtectedRoute(){
    const token = localStorage.getItem("token")
    const location = useLocation()

    if(!token) return <Navigate to="/signin" replace state={{from:location.pathname}} />
    return <Outlet/>
}