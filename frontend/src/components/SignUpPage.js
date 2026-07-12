import React, { useState } from 'react';
import { User, Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { Button } from './ui/button';

/**
 * A beautiful, premium credentials-only Sign Up Page component
 * styled using OKLCH Shadcn global CSS variables, Lucide icons, and the reusable Button.
 *
 * Props:
 * - onSignUpSubmit: Function called with ({ name, email, password }) on form submission.
 * - onNavigateToLogin: Function called to switch view to Login.
 */
export default function SignUpPage({ onSignUpSubmit, onNavigateToLogin }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const tempErrors = {};
    if (!name.trim()) {
      tempErrors.name = 'Full Name is required';
    }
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
    if (password !== confirmPassword) {
      tempErrors.confirmPassword = 'Passwords do not match';
    }
    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validate()) {
      if (onSignUpSubmit) {
        onSignUpSubmit({ name, email, password });
      } else {
        console.log('SignUp Submitted (No API Connected yet):', { name, email, password });
        alert(`Authentication API Placeholder:\nName: ${name}\nEmail: ${email}\nPassword length: ${password.length} chars`);
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-12 transition-colors duration-300 font-sans">
      
      {/* Decorative background glows */}
      <div className="absolute top-1/4 right-1/4 h-72 w-72 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 left-1/4 h-72 w-72 bg-accent/15 rounded-full blur-3xl pointer-events-none" />

      {/* SignUp Card */}
      <div className="relative w-full max-w-md bg-card border border-border rounded-xl shadow-lg p-8 sm:p-10 transition-all duration-300 hover:shadow-xl">
        
        {/* Header */}
        <div className="text-center space-y-2 mb-6">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground font-black text-xl tracking-wider shadow-sm mb-2">
            T
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Create an Account
          </h2>
          <p className="text-xs text-muted-foreground font-light">
            Enter your details to register a new admin profile
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Full Name field */}
          <div className="space-y-1.5 text-left">
            <label 
              htmlFor="signup-name" 
              className="text-xs font-semibold tracking-wide text-foreground/80 uppercase"
            >
              Full Name
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-muted-foreground pointer-events-none">
                <User className="h-4 w-4" />
              </span>
              <input
                id="signup-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="John Doe"
                className={`w-full pl-10 pr-3.5 py-2 rounded-lg border bg-background text-sm text-foreground placeholder-muted-foreground transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-ring ${
                  errors.name ? 'border-destructive focus:ring-destructive/30' : 'border-border focus:border-primary/50'
                }`}
              />
            </div>
            {errors.name && (
              <p className="text-[11px] text-destructive font-medium flex items-center mt-1">
                <span className="mr-1">⚠</span> {errors.name}
              </p>
            )}
          </div>

          {/* Email field */}
          <div className="space-y-1.5 text-left">
            <label 
              htmlFor="signup-email" 
              className="text-xs font-semibold tracking-wide text-foreground/80 uppercase"
            >
              Email Address
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-muted-foreground pointer-events-none">
                <Mail className="h-4 w-4" />
              </span>
              <input
                id="signup-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className={`w-full pl-10 pr-3.5 py-2 rounded-lg border bg-background text-sm text-foreground placeholder-muted-foreground transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-ring ${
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
            <label 
              htmlFor="signup-password" 
              className="text-xs font-semibold tracking-wide text-foreground/80 uppercase"
            >
              Password
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-muted-foreground pointer-events-none">
                <Lock className="h-4 w-4" />
              </span>
              <input
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={`w-full pl-10 pr-10 py-2 rounded-lg border bg-background text-sm text-foreground placeholder-muted-foreground transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-ring ${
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

          {/* Confirm Password field */}
          <div className="space-y-1.5 text-left">
            <label 
              htmlFor="signup-confirm-password" 
              className="text-xs font-semibold tracking-wide text-foreground/80 uppercase"
            >
              Confirm Password
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-muted-foreground pointer-events-none">
                <Lock className="h-4 w-4" />
              </span>
              <input
                id="signup-confirm-password"
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className={`w-full pl-10 pr-10 py-2 rounded-lg border bg-background text-sm text-foreground placeholder-muted-foreground transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-ring ${
                  errors.confirmPassword ? 'border-destructive focus:ring-destructive/30' : 'border-border focus:border-primary/50'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-muted-foreground hover:text-foreground focus:outline-none transition-colors cursor-pointer"
                aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
              >
                {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.confirmPassword && (
              <p className="text-[11px] text-destructive font-medium flex items-center mt-1">
                <span className="mr-1">⚠</span> {errors.confirmPassword}
              </p>
            )}
          </div>

          {/* Submit Button (using reusable Shadcn Button) */}
          <Button
            type="submit"
            className="w-full mt-4"
          >
            Create Account
          </Button>

        </form>

        {/* Footer Navigation */}
        <div className="text-center mt-6">
          <p className="text-xs text-muted-foreground font-light">
            Already have an account?{' '}
            <button
              onClick={onNavigateToLogin}
              className="text-primary hover:underline font-semibold focus:outline-none cursor-pointer"
            >
              Sign In
            </button>
          </p>
        </div>

      </div>
    </div>
  );
}
