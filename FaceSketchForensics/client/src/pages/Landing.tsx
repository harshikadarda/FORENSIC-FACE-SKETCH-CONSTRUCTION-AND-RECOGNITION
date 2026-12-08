import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Fingerprint, ScanFace, Users, Shield, Sparkles } from "lucide-react";
import { SiGoogle, SiGithub, SiApple } from "react-icons/si";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AuthForm } from "@/components/AuthForm";

export default function Landing() {
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <header className="border-b backdrop-blur-sm bg-background/80 sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-md">
              <ScanFace className="h-6 w-6 text-primary-foreground" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">Forensic Sketch Builder</h1>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="container mx-auto px-6 py-12 lg:py-20">
        <div className="max-w-4xl mx-auto mb-20">
          <div className="text-center mb-10">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
              <Sparkles className="h-4 w-4" />
              AI-Powered Face Detection
            </div>
            <h2 className="text-4xl lg:text-5xl font-bold mb-6 bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text">
              Professional Face Sketch Construction Tool
            </h2>
            <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto leading-relaxed">
              Build accurate composite sketches using drag-and-drop facial features.
              Manage datasets and save your work for forensic investigations.
            </p>
          </div>

          <Card className="w-full max-w-md mx-auto p-8 shadow-lg border-border/50">
            <div className="space-y-3 mb-6">
              <Button
                variant="outline"
                className="w-full h-11 font-medium"
                onClick={() => window.location.href = '/api/login'}
                data-testid="button-login-google"
              >
                <SiGoogle className="mr-2 h-4 w-4" />
                Continue with Google
              </Button>
              
              <Button
                variant="outline"
                className="w-full h-11 font-medium"
                onClick={() => window.location.href = '/api/login'}
                data-testid="button-login-github"
              >
                <SiGithub className="mr-2 h-4 w-4" />
                Continue with GitHub
              </Button>
              
              <Button
                variant="outline"
                className="w-full h-11 font-medium"
                onClick={() => window.location.href = '/api/login'}
                data-testid="button-login-apple"
              >
                <SiApple className="mr-2 h-4 w-4" />
                Continue with Apple
              </Button>
            </div>

            <div className="flex items-center gap-4 mb-6">
              <div className="flex-1 border-t border-border/50"></div>
              <span className="text-xs text-muted-foreground uppercase tracking-wider">or</span>
              <div className="flex-1 border-t border-border/50"></div>
            </div>
            
            <AuthForm 
              mode={authMode} 
              onToggleMode={() => setAuthMode(authMode === "login" ? "signup" : "login")} 
            />
          </Card>

          <p className="text-xs text-muted-foreground mt-6 text-center">
            By continuing, you agree to our Terms of Service and Privacy Policy
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5 max-w-6xl mx-auto">
          <Card className="p-6 hover-elevate transition-all duration-300 border-border/50 hover:border-primary/30 hover:shadow-md">
            <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
              <Fingerprint className="h-6 w-6 text-primary" />
            </div>
            <h3 className="font-semibold mb-2">Drag & Drop Features</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Intuitive interface for constructing composite sketches from predefined facial features
            </p>
          </Card>

          <Card className="p-6 hover-elevate transition-all duration-300 border-border/50 hover:border-primary/30 hover:shadow-md">
            <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
              <ScanFace className="h-6 w-6 text-primary" />
            </div>
            <h3 className="font-semibold mb-2">Save & Load Sketches</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Save your work and load previous sketches for ongoing investigations
            </p>
          </Card>

          <Card className="p-6 hover-elevate transition-all duration-300 border-border/50 hover:border-primary/30 hover:shadow-md">
            <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
              <Users className="h-6 w-6 text-primary" />
            </div>
            <h3 className="font-semibold mb-2">Individual Workspaces</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Secure personal workspace for each investigator to manage their cases
            </p>
          </Card>

          <Card className="p-6 hover-elevate transition-all duration-300 border-border/50 hover:border-primary/30 hover:shadow-md">
            <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
              <Shield className="h-6 w-6 text-primary" />
            </div>
            <h3 className="font-semibold mb-2">Import Datasets</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Upload custom facial feature datasets tailored to your investigations
            </p>
          </Card>
        </div>
      </main>
      
      <footer className="border-t mt-20 py-8">
        <div className="container mx-auto px-6 text-center text-sm text-muted-foreground">
          <p>Forensic Sketch Builder - Professional Law Enforcement Tool</p>
        </div>
      </footer>
    </div>
  );
}
