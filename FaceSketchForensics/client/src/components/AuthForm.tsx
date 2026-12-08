import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { SignupData, LoginData } from "@shared/schema";
import { signupSchema, loginSchema } from "@shared/schema";

const SAVED_EMAIL_KEY = "forensic_sketch_saved_email";

type AuthFormProps = {
  mode: "login" | "signup";
  onToggleMode: () => void;
};

export function AuthForm({ mode, onToggleMode }: AuthFormProps) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [hasSavedEmail, setHasSavedEmail] = useState(false);

  // Get saved email from localStorage
  const getSavedEmail = () => {
    try {
      return localStorage.getItem(SAVED_EMAIL_KEY) || "";
    } catch {
      return "";
    }
  };

  // Clear saved email
  const clearSavedEmail = () => {
    try {
      localStorage.removeItem(SAVED_EMAIL_KEY);
      setHasSavedEmail(false);
      loginForm.setValue("email", "");
      signupForm.setValue("email", "");
    } catch {
      // Ignore errors
    }
  };

  const signupForm = useForm<SignupData>({
    resolver: zodResolver(signupSchema),
    mode: "onChange",
    defaultValues: {
      email: getSavedEmail(),
      password: "",
      firstName: "",
      lastName: "",
    },
  });

  const loginForm = useForm<LoginData>({
    resolver: zodResolver(loginSchema),
    mode: "onChange",
    defaultValues: {
      email: getSavedEmail(),
      password: "",
    },
  });

  // Load saved email on mount
  useEffect(() => {
    const savedEmail = getSavedEmail();
    if (savedEmail) {
      loginForm.setValue("email", savedEmail);
      signupForm.setValue("email", savedEmail);
      setHasSavedEmail(true);
    }
  }, []);

  const onSubmit = async (data: SignupData | LoginData) => {
    setIsLoading(true);
    try {
      const endpoint =
        mode === "signup" ? "/api/auth/signup" : "/api/auth/login";
      const payload = mode === "login" ? { ...data, rememberMe } : data;
      await apiRequest("POST", endpoint, payload);

      // Save email to localStorage for quick login next time
      if (rememberMe) {
        try {
          localStorage.setItem(SAVED_EMAIL_KEY, data.email);
        } catch {
          // Ignore localStorage errors
        }
      }

      await queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });

      toast({
        title: mode === "signup" ? "Account created" : "Welcome back",
        description:
          mode === "signup"
            ? "Your account has been created successfully."
            : "You have been logged in successfully.",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || `Failed to ${mode}`,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignupSubmit = signupForm.handleSubmit((data) => onSubmit(data));
  const handleLoginSubmit = loginForm.handleSubmit((data) => onSubmit(data));

  return (
    <div className="w-full max-w-md mx-auto space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold">
          {mode === "signup" ? "Create an account" : "Welcome back"}
        </h2>
        <p className="text-sm text-muted-foreground mt-2">
          {mode === "signup"
            ? "Enter your details to get started"
            : "Enter your credentials to continue"}
        </p>
      </div>

      {mode === "signup" ? (
        <Form {...signupForm}>
          <form onSubmit={handleSignupSubmit} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="firstName" className="text-sm font-medium">
                First Name
              </label>
              <input
                id="firstName"
                type="text"
                placeholder="John"
                data-testid="input-firstname"
                autoComplete="given-name"
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
                {...signupForm.register("firstName")}
              />
              {signupForm.formState.errors.firstName && (
                <p className="text-sm font-medium text-destructive">
                  {signupForm.formState.errors.firstName.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <label htmlFor="lastName" className="text-sm font-medium">
                Last Name
              </label>
              <input
                id="lastName"
                type="text"
                placeholder="Doe"
                data-testid="input-lastname"
                autoComplete="family-name"
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
                {...signupForm.register("lastName")}
              />
              {signupForm.formState.errors.lastName && (
                <p className="text-sm font-medium text-destructive">
                  {signupForm.formState.errors.lastName.message}
                </p>
              )}
            </div>
            <FormField
              control={signupForm.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      placeholder="john@example.com"
                      data-testid="input-email"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={signupForm.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Password</FormLabel>
                  <FormControl>
                    <Input
                      type="password"
                      placeholder="At least 8 characters"
                      data-testid="input-password"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button
              type="submit"
              className="w-full"
              disabled={isLoading}
              data-testid="button-submit"
            >
              {isLoading ? "Creating account..." : "Create account"}
            </Button>
          </form>
        </Form>
      ) : (
        <Form {...loginForm}>
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            {hasSavedEmail && (
              <div className="flex items-center justify-between p-3 rounded-lg bg-primary/5 border border-primary/20 mb-2">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center">
                    <span className="text-sm font-semibold text-primary">
                      {getSavedEmail().charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Welcome back!</p>
                    <p className="text-sm font-medium truncate max-w-[180px]" data-testid="text-saved-email">
                      {getSavedEmail()}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={clearSavedEmail}
                  className="text-xs text-muted-foreground hover:text-foreground underline"
                  data-testid="button-use-different-account"
                >
                  Use different account
                </button>
              </div>
            )}
            <FormField
              control={loginForm.control}
              name="email"
              render={({ field }) => (
                <FormItem className={hasSavedEmail ? "hidden" : ""}>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      placeholder="john@example.com"
                      data-testid="input-email"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={loginForm.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Password</FormLabel>
                  <FormControl>
                    <Input
                      type="password"
                      placeholder="Enter your password"
                      data-testid="input-password"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="flex items-center space-x-2">
              <Checkbox 
                id="rememberMe" 
                checked={rememberMe}
                onCheckedChange={(checked) => setRememberMe(checked === true)}
                data-testid="checkbox-remember-me"
              />
              <label 
                htmlFor="rememberMe" 
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
              >
                Remember me for 30 days
              </label>
            </div>
            <Button
              type="submit"
              className="w-full"
              disabled={isLoading}
              data-testid="button-submit"
            >
              {isLoading ? "Logging in..." : "Log in"}
            </Button>
          </form>
        </Form>
      )}

      <div className="text-center text-sm">
        <span className="text-muted-foreground">
          {mode === "signup"
            ? "Already have an account?"
            : "Don't have an account?"}{" "}
        </span>
        <button
          type="button"
          onClick={onToggleMode}
          className="font-medium text-primary hover:underline"
          data-testid="button-toggle-mode"
        >
          {mode === "signup" ? "Log in" : "Sign up"}
        </button>
      </div>
    </div>
  );
}
