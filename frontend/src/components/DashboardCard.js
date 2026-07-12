import React from 'react';

/**
 * A beautiful, premium Dashboard Card component styled using Shadcn CSS variables
 * mapped to Tailwind CSS class tokens.
 *
 * Props:
 * - title: The label/title of the card (e.g., "Total Revenue")
 * - value: The main metric value (e.g., "$45,231.89")
 * - change: The percentage change (e.g., "+20.1%")
 * - isPositive: Boolean indicating if the change is positive (green) or negative (red)
 * - subtitle: Supporting description text (e.g., "from last month")
 * - icon: A Lucide component or React element
 * - accentColor: "green" | "orange" | "blue" - adds a left vertical indicator bar
 */
export default function DashboardCard({
  title = "Metric Title",
  value = "0.00",
  change = "+0.0%",
  isPositive = true,
  subtitle = "compared to last month",
  icon,
  accentColor
}) {
  // Helper to render icon correctly whether it's a component or element
  const renderIcon = () => {
    if (!icon) return null;
    if (typeof icon === 'function') {
      const IconComponent = icon;
      return <IconComponent className="h-4.5 w-4.5" />;
    }
    return icon;
  };

  // Accent vertical bar styling
  const accentBarClasses = {
    green: 'bg-emerald-500 dark:bg-emerald-400',
    orange: 'bg-amber-500 dark:bg-amber-400',
    blue: 'bg-primary'
  };

  return (
    <div className="relative overflow-hidden rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-md group">
      
      {/* Accent bar on the left edge (matches mockup image) */}
      {accentColor && accentBarClasses[accentColor] && (
        <div className={`absolute left-0 top-0 bottom-0 w-1 ${accentBarClasses[accentColor]}`} />
      )}

      {/* Background soft glow decoration that appears on card hover */}
      <div className="absolute -right-16 -top-16 h-32 w-32 rounded-full bg-primary/5 opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100" />
      
      {/* Header section containing title and icon */}
      <div className="flex items-center justify-between space-y-0 pb-3">
        <h3 className="text-xs font-semibold tracking-wider uppercase text-muted-foreground transition-colors group-hover:text-card-foreground/80">
          {title}
        </h3>
        {icon && (
          <div className="rounded-lg bg-muted p-2 text-muted-foreground transition-all duration-300 group-hover:bg-primary group-hover:text-primary-foreground">
            {renderIcon()}
          </div>
        )}
      </div>

      {/* Main content: large value display */}
      <div className="flex flex-col space-y-1.5">
        <div className="text-3xl font-bold tracking-tight text-foreground transition-all duration-300 group-hover:scale-[1.01] origin-left">
          {value}
        </div>
        
        {/* Footer/Trend info */}
        <div className="flex items-center space-x-1.5 text-xs text-muted-foreground">
          <span 
            className={`inline-flex items-center rounded-full px-2 py-0.5 font-medium transition-all duration-300 ${
              isPositive 
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 group-hover:bg-emerald-500/20' 
                : 'bg-destructive/10 text-destructive dark:text-destructive-foreground/90 group-hover:bg-destructive/20'
            }`}
          >
            {/* Tiny indicator arrow */}
            <svg 
              className={`mr-1 h-3 w-3 transition-transform duration-300 ${isPositive ? 'rotate-0' : 'rotate-180'}`} 
              fill="none" 
              viewBox="0 0 24 24" 
              stroke="currentColor" 
              strokeWidth="2.5"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 10l7-7m0 0l7 7m-7-7v18" />
            </svg>
            {change}
          </span>
          <span className="font-light transition-colors group-hover:text-muted-foreground/80">
            {subtitle}
          </span>
        </div>
      </div>
    </div>
  );
}
