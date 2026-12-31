interface LogoProps {
  className?: string;
  size?: "sm" | "md" | "lg";
}

export const Logo = ({ className = "", size = "md" }: LogoProps) => {
  const sizeClasses = {
    sm: "h-8",
    md: "h-12",
    lg: "h-16"
  };

  return (
    <img 
      src="/images/logo.png" 
      alt="ViralBot AI Logo" 
      className={`${sizeClasses[size]} w-auto ${className}`}
    />
  );
};