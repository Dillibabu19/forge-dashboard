import type { ComponentProps } from "react";
import { Link } from "react-router-dom";
import clsx from "clsx";

export const TextLink = ({ className, ...props }: ComponentProps<typeof Link>) => (
  <Link className={clsx("rounded font-medium text-link hover:underline", className)} {...props} />
);
