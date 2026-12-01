declare module "@ps5-react/core" {
  export function useNavigationEvents(listener:(event:{type:"move"|"blocked"|"press"|"back"|"action";direction?:"up"|"down"|"left"|"right";handled?:boolean;action?:string})=>void):void;
  import type { ComponentType, ReactNode } from "react";
  export type NativeProps = {
    children?: ReactNode;
    style?: any;
    [key: string]: any;
  };
  export const View: ComponentType<NativeProps>;
  export const Text: ComponentType<NativeProps>;
  export const Image: ComponentType<NativeProps>;
  export const Svg: ComponentType<NativeProps>;
  export const Path: ComponentType<NativeProps>;
  export const Circle: ComponentType<NativeProps>;
  export const Rect: ComponentType<NativeProps>;
  export const FocusScope: ComponentType<NativeProps>;
  export const ScrollView: ComponentType<NativeProps>;
  export const motion: { View: ComponentType<NativeProps> };
  export function useFocus(): {focusedKey:string|null;focus:(key:string)=>boolean;blur:()=>void};
}
