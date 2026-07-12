import React, { useState } from 'react';
import { User, Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { Button } from './ui/button';

export default function SignUpPage({ onSignUpSubmit, onNavigateToLogin }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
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
      onSignUpSubmit({ name, email, password });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-12 transition-colors duration-300 font-sans">
      <div className="absolute top-1/4 right-1/4 h-72 w-72 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 left-1/4 h-72 w-72 bg-accent/15 rounded-full blur-3xl pointer-events-none" />

      <div className="relative w-full max-w-md bg-card border border-border rounded-xl shadow-lg p-8 sm:p-10 transition-all duration-300 hover:shadow-xl">
        <div className="text-center space-y-2 mb-8">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground font-black text-xl tracking-wider shadow-sm mb-2">T</div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">Create Dispatcher Account</h2>
          <p className="text-xs text-muted-foreground">Register to join your organization fleet</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide block">Full Name</label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="John Doe"
                className={`w-full rounded-md border bg-muted/30 pl-10 pr-4 py-2 text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all ${
                  errors.name ? 'border-destructive' : 'border-border'
                }`}
                required
              />
            </div>
            {errors.name && <p className="text-[10px] text-destructive font-medium mt-1">{errors.name}</p>}
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide block">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@company.com"
                className={`w-full rounded-md border bg-muted/30 pl-10 pr-4 py-2 text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all ${
                  errors.email ? 'border-destructive' : 'border-border'
                }`}
                required
              />
            </div>
            {errors.email && <p className="text-[10px] text-destructive font-medium mt-1">{errors.email}</p>}
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide block">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className={`w-full rounded-md border bg-muted/30 pl-10 pr-10 py-2 text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all ${
                  errors.password ? 'border-destructive' : 'border-border'
                }`}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer focus:outline-none"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && <p className="text-[10px] text-destructive font-medium mt-1">{errors.password}</p>}
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide block">Confirm Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className={`w-full rounded-md border bg-muted/30 pl-10 pr-4 py-2 text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all ${
                  errors.confirmPassword ? 'border-destructive' : 'border-border'
                }`}
                required
              />
            </div>
            {errors.confirmPassword && <p className="text-[10px] text-destructive font-medium mt-1">{errors.confirmPassword}</p>}
          </div>

          <Button type="submit" className="w-full h-10 text-xs mt-2">Sign Up</Button>
        </form>

        <div className="relative flex py-5 items-center">
          <div className="flex-grow border-t border-border/80"></div>
          <span className="flex-shrink mx-4 text-[10px] text-muted-foreground uppercase font-bold tracking-widest font-sans">Already Registered?</span>
          <div className="flex-grow border-t border-border/80"></div>
        </div>

        <Button variant="outline" className="w-full h-10 text-xs" onClick={onNavigateToLogin}>
          Sign In
        </Button>
      </div>
    </div>
  );
}
