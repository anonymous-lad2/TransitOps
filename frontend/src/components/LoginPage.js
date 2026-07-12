import React, { useState } from 'react';
import { Eye, EyeOff, Mail, Lock } from 'lucide-react';
import { Button } from './ui/button';

/**
 * A beautiful, premium credentials-only Login Page component
 * styled using OKLCH Shadcn global CSS variables and Lucide icons.
 *
 * Props:
 * - onLoginSubmit: Function called with ({ email, password }) on form submission.
 * - onNavigateToSignUp: Function called to switch view to Sign Up.
 */
export default function LoginPage({ onLoginSubmit, onNavigateToSignUp }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const tempErrors = {};
    if (!email) {
      tempErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      tempErrors.email = 'Please enter a valid email address';
    }
    if (!password) {
      tempErrors.password = 'Password is required';
    } else if (password.length < 6) {
      tempErrors.password = 'Password must be at least 6 characters';
    }
    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validate()) {
      if (onLoginSubmit) {
        onLoginSubmit({ email, password });
      } else {
        console.log('Login Submitted (No API Connected yet):', { email, password });
        alert(`Authentication API Placeholder:\nEmail: ${email}\nPassword length: ${password.length} chars`);
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-12 transition-colors duration-300 font-sans">
      
      {/* Decorative background glows */}
      <div className="absolute top-1/4 left-1/4 h-72 w-72 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 h-72 w-72 bg-accent/15 rounded-full blur-3xl pointer-events-none" />

      {/* Login Card */}
      <div className="relative w-full max-w-md bg-card border border-border rounded-xl shadow-lg p-8 sm:p-10 transition-all duration-300 hover:shadow-xl">
        
        {/* Header */}
        <div className="text-center space-y-2 mb-8">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground font-black text-xl tracking-wider shadow-sm mb-2">
            T
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Welcome Back
          </h2>
          <p className="text-xs text-muted-foreground font-light">
            Enter your credentials to access your TransitOps account
          </p>
        </div>

        {/* Credentials Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          
          {/* Email field */}
          <div className="space-y-1.5 text-left">
            <label 
              htmlFor="login-email" 
              className="text-xs font-semibold tracking-wide text-foreground/80 uppercase"
            >
              Email Address
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-muted-foreground pointer-events-none">
                <Mail className="h-4 w-4" />
              </span>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className={`w-full pl-10 pr-3.5 py-2.5 rounded-lg border bg-background text-sm text-foreground placeholder-muted-foreground transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-ring ${
                  errors.email ? 'border-destructive focus:ring-destructive/30' : 'border-border focus:border-primary/50'
                }`}
              />
            </div>
            {errors.email && (
              <p className="text-[11px] text-destructive font-medium flex items-center mt-1">
                <span className="mr-1">⚠</span> {errors.email}
              </p>
            )}
          </div>

          {/* Password field */}
          <div className="space-y-1.5 text-left">
            <div className="flex items-center justify-between">
              <label 
                htmlFor="login-password" 
                className="text-xs font-semibold tracking-wide text-foreground/80 uppercase"
              >
                Password
              </label>
              <button 
                type="button"
                onClick={() => alert("Forgot Password Placeholder action.")}
                className="text-xs text-primary hover:underline font-medium focus:outline-none cursor-pointer"
              >
                Forgot password?
              </button>
            </div>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-muted-foreground pointer-events-none">
                <Lock className="h-4 w-4" />
              </span>
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={`w-full pl-10 pr-10 py-2.5 rounded-lg border bg-background text-sm text-foreground placeholder-muted-foreground transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-ring ${
                  errors.password ? 'border-destructive focus:ring-destructive/30' : 'border-border focus:border-primary/50'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-muted-foreground hover:text-foreground focus:outline-none transition-colors cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="text-[11px] text-destructive font-medium flex items-center mt-1">
                <span className="mr-1">⚠</span> {errors.password}
              </p>
            )}
          </div>

          {/* Action Submit Button (using reusable Shadcn Button) */}
          <Button
            type="submit"
            className="w-full mt-2"
          >
            Sign In
          </Button>

        </form>

        {/* Footer Navigation */}
        <div className="text-center mt-6">
          <p className="text-xs text-muted-foreground font-light">
            Don't have an account?{' '}
            <button
              onClick={onNavigateToSignUp}
              className="text-primary hover:underline font-semibold focus:outline-none cursor-pointer"
            >
              Sign Up
            </button>
          </p>
        </div>

      </div>
    </div>
  );
}
