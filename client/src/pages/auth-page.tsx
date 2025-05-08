import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

// Login form schema
const loginSchema = z.object({
  email: z.string().email({ message: "Please enter a valid email address" }),
  password: z
    .string()
    .min(6, { message: "Password must be at least 6 characters" }),
});

type LoginValues = z.infer<typeof loginSchema>;

// Registration form schema
const registerSchema = z
  .object({
    email: z
      .string()
      .email({ message: "Please enter a valid email address" })
      .min(1, { message: "Email is required" }),
    firstName: z.string().min(1, { message: "First name is required" }),
    lastName: z.string().min(1, { message: "Last name is required" }),
    password: z
      .string()
      .min(6, { message: "Password must be at least 6 characters" }),
    confirmPassword: z
      .string()
      .min(6, { message: "Password must be at least 6 characters" }),
    token: z.string().min(1, { message: "Invitation token is required" }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type RegisterValues = z.infer<typeof registerSchema>;

export default function AuthPage() {
  const [location, navigate] = useLocation();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<string>("login");
  const [validatingInvitation, setValidatingInvitation] = useState(false);
  const { user, loginMutation, registerMutation, validateInvitationMutation } =
    useAuth();

  // Get token from URL if present
  const urlParams = new URLSearchParams(window.location.search);
  const inviteToken = urlParams.get("token");

  // COMPLETE REWRITE: If user is already logged in, ONLY redirect if we're on the auth page
  useEffect(() => {
    const isAuthPage = window.location.pathname === "/auth";
    if (user && isAuthPage) {
      console.log(
        "User is authenticated and on auth page, redirecting to dashboard:",
        user,
      );
      navigate("/");
    }
  }, [user, navigate]);

  // If token is present, validate and switch to register tab
  useEffect(() => {
    if (inviteToken) {
      setActiveTab("register");
      registerForm.setValue("token", inviteToken);

      setValidatingInvitation(true);
      validateInvitationMutation.mutate(inviteToken, {
        onSuccess: (data) => {
          if (data.valid) {
            registerForm.setValue("email", data.email);
            toast({
              title: "Valid invitation",
              description: `You're invited as a ${data.role}. Please complete your registration.`,
            });
          }
          setValidatingInvitation(false);
        },
        onError: () => {
          setValidatingInvitation(false);
          toast({
            title: "Invalid invitation",
            description: "The invitation token is invalid or has expired.",
            variant: "destructive",
          });
        },
      });
    }
  }, [inviteToken]);

  // Login form
  const loginForm = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  // Register form
  const registerForm = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      email: "",
      firstName: "",
      lastName: "",
      password: "",
      confirmPassword: "",
      token: inviteToken || "",
    },
  });

  // Handle login submission
  const onLoginSubmit = (values: LoginValues) => {
    loginMutation.mutate(values);
  };

  // Handle register submission
  const onRegisterSubmit = (values: RegisterValues) => {
    const { confirmPassword, ...registerData } = values;
    registerMutation.mutate(registerData);
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Hero Section - Inspired by PipelineCRM */}
      <div className="hidden md:flex md:w-1/2 bg-[#14213D] flex-col justify-center p-12">
        <div className="text-center">
          <h1 className="text-5xl font-bold mb-4 text-white">
            <span className="block">CRM for</span>
            <span className="text-[#FFDE15]">Dealerships</span>
            <span className="block text-white">by Dealerships</span>
          </h1>

          <h2 className="text-xl text-white/90 mb-8 max-w-md mx-auto">
            A specialized platform for agricultural and construction equipment
            sales teams
          </h2>

          <div className="bg-[#1D2A4A] rounded-lg p-6 mb-8 text-left">
            <p className="text-white/80 italic mb-4">
              "BRIM CRM has transformed how we track deals and manage customer
              relationships. The intuitive interface means our team actually
              uses it every day."
            </p>
            <p className="text-[#FFDE15] font-medium">
              - Equipment Sales Manager
            </p>
          </div>

          <div className="space-y-5 text-left">
            <div className="flex items-center bg-[#1D2A4A] p-4 rounded-lg">
              <div className="mr-4 p-2 bg-[#FFDE15] rounded-full">
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#14213D"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-5 h-5"
                >
                  <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
                  <polyline points="7.5 4.21 12 6.81 16.5 4.21"></polyline>
                  <polyline points="7.5 19.79 7.5 14.6 3 12"></polyline>
                  <polyline points="21 12 16.5 14.6 16.5 19.79"></polyline>
                  <polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline>
                  <line x1="12" y1="22.08" x2="12" y2="12"></line>
                </svg>
              </div>
              <div>
                <h3 className="font-semibold text-white">
                  Real-time Pipeline Visualization
                </h3>
                <p className="text-white/70">
                  Track deals through your sales pipeline
                </p>
              </div>
            </div>

            <div className="flex items-center bg-[#1D2A4A] p-4 rounded-lg">
              <div className="mr-4 p-2 bg-[#FFDE15] rounded-full">
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#14213D"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-5 h-5"
                >
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                  <circle cx="9" cy="7" r="4"></circle>
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                  <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                </svg>
              </div>
              <div>
                <h3 className="font-semibold text-white">Contact Management</h3>
                <p className="text-white/70">
                  Manage leads, contacts, and customers
                </p>
              </div>
            </div>

            <div className="flex items-center bg-[#1D2A4A] p-4 rounded-lg">
              <div className="mr-4 p-2 bg-[#FFDE15] rounded-full">
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#14213D"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-5 h-5"
                >
                  <path d="M12 20h9"></path>
                  <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
                </svg>
              </div>
              <div>
                <h3 className="font-semibold text-white">Activity Tracking</h3>
                <p className="text-white/70">
                  Record all interactions with customers
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Auth Forms */}
      <div className="w-full md:w-1/2 flex items-center justify-center p-8 bg-gray-50">
        <div className="w-full max-w-md">
          <div className="mb-8 text-center">
            <h2 className="text-3xl font-bold text-[#14213D] mb-2">
              Welcome to BRIM CRM
            </h2>
            <p className="text-slate-600">
              Your dealership management solution
            </p>
          </div>

          <Tabs
            defaultValue="login"
            value={activeTab}
            onValueChange={setActiveTab}
            className="w-full"
          >
            <TabsList className="grid w-full grid-cols-2 mb-6 bg-slate-100">
              <TabsTrigger
                value="login"
                className="data-[state=active]:bg-[#14213D] data-[state=active]:text-white"
              >
                Login
              </TabsTrigger>
              <TabsTrigger
                value="register"
                disabled={!inviteToken}
                className="data-[state=active]:bg-[#14213D] data-[state=active]:text-white"
              >
                Register
              </TabsTrigger>
            </TabsList>

            <TabsContent value="login">
              <Card className="border-none shadow-lg">
                <CardHeader className="pb-4">
                  <CardTitle className="text-[#14213D] text-2xl">
                    Login to your account
                  </CardTitle>
                  <CardDescription>
                    Enter your credentials to access the CRM
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Form {...loginForm}>
                    <form
                      onSubmit={loginForm.handleSubmit(onLoginSubmit)}
                      className="space-y-5"
                    >
                      <FormField
                        control={loginForm.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-[#14213D]">
                              Email
                            </FormLabel>
                            <FormControl>
                              <Input
                                placeholder="email@example.com"
                                type="email"
                                className="h-11 border-slate-300"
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
                            <FormLabel className="text-[#14213D]">
                              Password
                            </FormLabel>
                            <FormControl>
                              <Input
                                placeholder="Enter your password"
                                type="password"
                                className="h-11 border-slate-300"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <Button
                        type="submit"
                        className="w-full h-11 bg-[#FFDE15] hover:bg-[#FFCE15] text-[#14213D] font-medium text-lg"
                        disabled={loginMutation.isPending}
                      >
                        {loginMutation.isPending ? (
                          <>
                            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                            Logging in...
                          </>
                        ) : (
                          "Login"
                        )}
                      </Button>
                    </form>
                  </Form>
                </CardContent>
                <CardFooter className="flex justify-center pb-6">
                  <div className="text-center">
                    <p className="text-slate-600">
                      Need an account? Contact your manager for an invitation.
                    </p>
                    <div className="mt-4 text-xs text-slate-500">
                      <span>Default logins: </span>
                      <span className="font-mono bg-slate-100 px-1 py-0.5 rounded">
                        admin@brimcrm.com
                      </span>{" "}
                      /
                      <span className="font-mono bg-slate-100 px-1 py-0.5 rounded">
                        password123
                      </span>
                    </div>
                  </div>
                </CardFooter>
              </Card>
            </TabsContent>

            <TabsContent value="register">
              <Card className="border-none shadow-lg">
                <CardHeader className="pb-4">
                  <CardTitle className="text-[#14213D] text-2xl">
                    Complete your registration
                  </CardTitle>
                  <CardDescription>
                    Create your account with the invitation you received
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {validatingInvitation ? (
                    <div className="flex flex-col items-center justify-center py-8">
                      <Loader2 className="h-8 w-8 animate-spin text-[#4CD7D0] mb-4" />
                      <p className="text-slate-600">
                        Validating your invitation...
                      </p>
                    </div>
                  ) : (
                    <Form {...registerForm}>
                      <form
                        onSubmit={registerForm.handleSubmit(onRegisterSubmit)}
                        className="space-y-5"
                      >
                        <FormField
                          control={registerForm.control}
                          name="token"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-[#14213D]">
                                Invitation Token
                              </FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="Your invitation token"
                                  className="h-11 border-slate-300"
                                  {...field}
                                  disabled={!!inviteToken}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={registerForm.control}
                          name="email"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-[#14213D]">
                                Email
                              </FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="email@example.com"
                                  type="email"
                                  className="h-11 border-slate-300"
                                  {...field}
                                  disabled={
                                    validateInvitationMutation.isSuccess
                                  }
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <div className="grid grid-cols-2 gap-4">
                          <FormField
                            control={registerForm.control}
                            name="firstName"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-[#14213D]">
                                  First Name
                                </FormLabel>
                                <FormControl>
                                  <Input
                                    placeholder="John"
                                    className="h-11 border-slate-300"
                                    {...field}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={registerForm.control}
                            name="lastName"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-[#14213D]">
                                  Last Name
                                </FormLabel>
                                <FormControl>
                                  <Input
                                    placeholder="Doe"
                                    className="h-11 border-slate-300"
                                    {...field}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                        <FormField
                          control={registerForm.control}
                          name="password"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-[#14213D]">
                                Password
                              </FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="Create a password"
                                  type="password"
                                  className="h-11 border-slate-300"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={registerForm.control}
                          name="confirmPassword"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-[#14213D]">
                                Confirm Password
                              </FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="Confirm your password"
                                  type="password"
                                  className="h-11 border-slate-300"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <Button
                          type="submit"
                          className="w-full h-11 bg-[#FFDE15] hover:bg-[#FFCE15] text-[#14213D] font-medium text-lg"
                          disabled={registerMutation.isPending}
                        >
                          {registerMutation.isPending ? (
                            <>
                              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                              Creating account...
                            </>
                          ) : (
                            "Create Account"
                          )}
                        </Button>
                      </form>
                    </Form>
                  )}
                </CardContent>
                <CardFooter className="flex justify-center pb-6">
                  <p className="text-slate-600">
                    Already have an account?{" "}
                    <Button
                      variant="link"
                      className="p-0 h-auto font-medium text-[#14213D]"
                      onClick={() => setActiveTab("login")}
                    >
                      Login instead
                    </Button>
                  </p>
                </CardFooter>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
