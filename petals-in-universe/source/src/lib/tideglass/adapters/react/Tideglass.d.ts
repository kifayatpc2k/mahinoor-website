import type {
  ForwardRefExoticComponent,
  HTMLAttributes,
  RefAttributes,
} from "react";

export interface TideglassOptions {
  glassSize?: number | string;
  glassTint?: string;
  sandColor?: string;
  sunlight?: number | string;
  speed?: number | string;
}

export interface TideglassHandle {
  getState(): unknown;
  pause(): void;
  play(): void;
}

export interface TideglassProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "dangerouslySetInnerHTML"> {
  options?: TideglassOptions;
  onReady?: (handle: TideglassHandle) => void;
  onError?: (error: unknown) => void;
}

export declare const Tideglass: ForwardRefExoticComponent<
  TideglassProps & RefAttributes<TideglassHandle>
>;

export default Tideglass;