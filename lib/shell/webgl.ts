let works: boolean | undefined;

/** Whether this browser really gives out a WebGL 2 context. Knowing the API
    isn't enough: a blocked or missing GPU still refuses one, and three.js
    then logs an error. Tried once per page. */
export function webglWorks(): boolean {
  if (works !== undefined) return works;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    works = !!gl;
  } catch {
    works = false;
  }
  return works;
}
