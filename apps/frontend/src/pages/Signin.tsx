import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { signInSchema } from "@repo/validators/auth";
import { Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";

export function Signin(){
    const [email,setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [loading,setLoading] = useState(false)
    const location = useLocation()
    const navigate = useNavigate()
    const from = (location.state as {from?: string})?.from || '/dashboard'


    async function handleSubmit(e:FormEvent){
        e.preventDefault()
        const parsed = signInSchema.safeParse({email, password})
        if(!parsed.success){
            toast.error(parsed.error.issues[0].message || "invalid input")
        }
        setLoading(true)
        try {
            const response = await api.post("/api/v1/signin", parsed.data)
            if(response.data.token) localStorage.setItem("token",response.data.token)
            if(response.data.user) localStorage.setItem("user",response.data.user)
            toast.success(`Welcome back! ${response.data.name}`)
            navigate(from,{replace:true})
        } catch (error) {
            console.log(error)
            toast.error("Sign in failed");
        }finally{
            setLoading(false)
        }

    }
    return <div className="min-h-screen flex items-center justify-center bg-muted/40 p-4">
        <Card className="w-full max-w-md shadow-sm">
            <CardHeader>
                <CardTitle>Welcome Back</CardTitle>
                <CardDescription>Sign in to your FlowState account</CardDescription>
            </CardHeader>
            <form onSubmit={handleSubmit}>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="email">Email</Label>
                        <Input id="email" type="email" placeholder="you@example.com" value={email} onChange={(e)=>setEmail(e.target.value)} required/>
                    </div>
                    <div>
                        <Label htmlFor="password">Password</Label>
                        <Input id="password" type="password" placeholder="••••••••" value={password} onChange={(e)=>setPassword(e.target.value)} required/>
                    </div>
                </CardContent>
                <CardFooter className="flex flex-col gap-4 pt-6">
                    <Button type="submit" className="w-full" disabled={loading} >
                        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                        {loading? "Signin in...":"Signin"}
                    </Button>
                    <p className="text-sm text-muted-foreground text-center">
                        Don't have an account?{" "}
                        <Link to="/signup" className="text-primary font-medium hover:underline">Signup</Link>
                    </p>
                </CardFooter>
            </form>
        </Card>
    </div>


}