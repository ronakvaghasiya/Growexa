import Link from "next/link";
import { buttonVariants, cn, type ButtonProps } from "@growexa/ui";

type Props = {
  href: string;
  children: React.ReactNode;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  className?: string;
  external?: boolean;
};

export function CtaLink({
  href,
  children,
  variant = "primary",
  size = "lg",
  className,
  external,
}: Props) {
  const classes = cn(buttonVariants({ variant, size }), className);
  if (external) {
    return (
      <a href={href} className={classes} rel="noopener noreferrer">
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={classes}>
      {children}
    </Link>
  );
}
