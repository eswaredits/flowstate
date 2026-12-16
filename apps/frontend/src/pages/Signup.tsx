import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {signUpSchema} from "@repo/validators/auth"
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
export function Signup(){
    const [name, setName] = useState("")
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [description, setDescription] = useState("")
    const [loading, setLoading] = useState(false)

    const navigate = useNavigate()
    const location = useLocation()
    const from = (location.state as {from?: string})?.from || '/dashboard'
    
    async function handleSubmit(e:FormEvent){
        e.preventDefault()
        
        const payload = {
            name,
            email,
            password,
            ...(description.trim()?{description:description.trim()}:{})
        }

        const parsed = signUpSchema.safeParse(payload)
        if(!parsed.success) {
            toast.error(parsed.error.issues[0]?.message || 'invalid iput')
            return 
        }
        setLoading(true)
        try {
            const response = await api.post("/api/v1/signup", parsed.data)
            if(response.data.token) localStorage.setItem("token",response.data.token)
            if(response.data.newUser) localStorage.setItem("user", JSON.stringify(response.data.newUser))
            toast.success('Account created!')
            navigate(from,{replace:true})

        } catch (error) {
        console.log(error)
        toast.error("Sign up failed");
      } 
        finally{
        setLoading(false)
    }
    }

    return <div className="min-h-screen flex items-center justify-center bg-muted/40 p-4">
        <Card className="w-full max-w-md shadow-md">
            <CardHeader>
                <CardTitle className="text-2xl">Create an account</CardTitle>
                <CardDescription>Get started with flowstate</CardDescription>
            </CardHeader>
            <form onSubmit={handleSubmit}>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="name">Name</Label>   
                        <Input id="name" placeholder='virat kohli' value={name}  onChange={(e)=>setName(e.target.value)} required/>          
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="email">Email</Label>
                        <Input id="email" type="email" placeholder="you@example.com" value={email} onChange={(e)=>setEmail(e.target.value)} required />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="password">Password</Label>
                        <Input id="password" type="password" placeholder="••••••••" value={password} onChange={(e)=>setPassword(e.target.value)} required/>
                    </div>
                    <div className="space-y-2 pb-3">
                        <Label>Bio (optional)</Label>
                        <Input id='description' placeholder="Frontend developer" value={description} onChange={(e)=>setDescription(e.target.value)} />
                    </div>
                </CardContent>
                <CardFooter className="flex flex-col gap-4 pt-6">
                    <Button type="submit" className='w-full' disabled={loading}>
                        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin"/> }
                        {loading ? "Creating account...":"Signup"}
                    </Button>
                    <p className="text-sm text-muted-foreground text-center">
                        Already have an account?{" "}
                        <Link to="/signin" className="text-primary font-medium hover:underline">Signin</Link>
                    </p>
                </CardFooter>
            </form>
        </Card>
    </div>
}