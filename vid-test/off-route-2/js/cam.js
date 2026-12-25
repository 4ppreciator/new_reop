// One camera for both layers: the 3D page renders bricks through it, the 2D page draws grid lines and wall type through it.
// { p:[x,y,z], yaw, pitch, f (focal length in px), cx, cy (principal point: moving it is an architect's lens shift) }
export const W = 1920, H = 1080;
// front view: the sensor is parallel to the wall, so type on the wall is never distorted; w = world width of the frame at z=0, fy = screen height of the floor there
export const front = ({ x = 0, w = 58, d = 72, h = 15, fy = 800, cx = 960 } = {}) => { const k = W / w; return { p: [x, h, d], yaw: 0, pitch: 0, f: k * d, cx, cy: fy - h * k }; };
// free view: from a point, towards a point, fov = vertical angle in degrees
export const look = (p, a, fov = 26, cx = W / 2, cy = H / 2) => { const dx = a[0] - p[0], dy = a[1] - p[1], dz = a[2] - p[2]; return { p: [...p], yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)), f: H / 2 / Math.tan(fov * Math.PI / 360), cx, cy }; };
const L = (a, b, u) => a + (b - a) * u;
export const mix = (a, b, u) => u <= 0 ? a : u >= 1 ? b : { p: a.p.map((v, i) => L(v, b.p[i], u)), yaw: L(a.yaw, b.yaw, u), pitch: L(a.pitch, b.pitch, u), f: L(a.f, b.f, u), cx: L(a.cx, b.cx, u), cy: L(a.cy, b.cy, u) };
export const shift = (c, dx = 0, dy = 0) => ({ ...c, cx: c.cx + dx, cy: c.cy + dy });   // screen-space shake
export function proj(c) {
  const sy = Math.sin(c.yaw), cy = Math.cos(c.yaw), sp = Math.sin(c.pitch), cp = Math.cos(c.pitch);
  const view = (X, Y, Z) => { const a = X - c.p[0], b = Y - c.p[1], d = Z - c.p[2], x = a * cy - d * sy, z = a * sy + d * cy; return [x, b * cp + z * sp, -b * sp + z * cp]; };
  const P = (X, Y, Z) => { const [x, y, z] = view(X, Y, Z), k = c.f / -z; return [c.cx + x * k, c.cy - y * k, k]; };
  P.line = (a, b, near = .5) => { let u = view(...a), v = view(...b); if (u[2] > -near && v[2] > -near) return null; if (u[2] > -near || v[2] > -near) { const t = (-near - u[2]) / (v[2] - u[2]), m = u.map((q, i) => q + (v[i] - q) * t); if (u[2] > -near) u = m; else v = m; } const s = q => [c.cx + q[0] * c.f / -q[2], c.cy - q[1] * c.f / -q[2]]; return [s(u), s(v)]; };
  P.flat = Math.abs(c.yaw) < 1e-4 && Math.abs(c.pitch) < 1e-4; return P;
}
export function apply(cam3, c, near = 2, far = 900) {   // set a three.js camera to this view
  cam3.rotation.order = 'YXZ'; cam3.position.set(...c.p); cam3.rotation.set(c.pitch, c.yaw, 0); cam3.near = near; cam3.far = far;
  cam3.projectionMatrix.makePerspective(-c.cx / c.f * near, (W - c.cx) / c.f * near, c.cy / c.f * near, -(H - c.cy) / c.f * near, near, far, cam3.coordinateSystem); cam3.projectionMatrixInverse.copy(cam3.projectionMatrix).invert(); cam3.updateMatrixWorld(true);
}
