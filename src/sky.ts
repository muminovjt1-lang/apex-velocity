import * as T from "three";
export function skyDome(night: boolean, sunset: boolean, wet: boolean) {
  const top = night
    ? "#060623"
    : wet
      ? "#526079"
      : sunset
        ? "#402d82"
        : "#087acb";
  const middle = night
    ? "#23235e"
    : wet
      ? "#91a4bb"
      : sunset
        ? "#ff673d"
        : "#62c6ff";
  const low = night
    ? "#b33385"
    : wet
      ? "#d2dfe6"
      : sunset
        ? "#ffdda2"
        : "#fffdda";
  const sky = new T.Mesh(
    new T.SphereGeometry(630, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        high: { value: new T.Color(top) },
        mid: { value: new T.Color(middle) },
        low: { value: new T.Color(low) },
        strength: { value: wet ? 0 : night ? 0.27 : 1 },
      },
      vertexShader:
        "varying vec3 dir;void main(){dir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 dir;
uniform vec3 high,mid,low;
uniform float strength;
void main(){
vec3 p=normalize(dir);
float h=max(0.,p.y);
vec3 color=mix(mix(low,mid,smoothstep(-.05,.24,h)),high,smoothstep(.13,.68,h));
float d=distance(p,normalize(vec3(.42,.205,-1.)));
color+=vec3(1.,.83,.58)*strength*((1.-smoothstep(.044,.048,d))*2.+.022/(d+.001));
gl_FragColor=vec4(color,1.);
#include <colorspace_fragment>
}`,
    }),
  );
  sky.renderOrder = -10;
  return sky;
}
