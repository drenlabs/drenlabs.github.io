// An inclined accretion disk viewed along bent light paths. The foreground
// stars share the camera's forward motion. All movement comes from scrolling.
(() => {
  const scene = document.querySelector('.space');
  if (!scene) return;
  const sky = scene.querySelector('.stars');
  const disk = scene.querySelector('.orbit');
  const ctx = sky.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(width < 790px)');
  const clamp = x => Math.max(0, Math.min(x, 1));
  const ease = t => t*t*(3 - 2*t);
  let seed = 444;
  const random = () => (seed = Math.imul(seed,1664525) + 1013904223 >>> 0) / 4294967296;

  // Tabulate the inverse radius u for a range of impact parameters b.
  // Schwarzschild units, r_s = 1. The second disk crossing is pi radians
  // past the first one. Pack u into two channels for linearly filtered reads.
  function orbits() {
    const pixels = new Uint8Array(1024*512*4);
    const dt = Math.PI*2/511;
    for (let x = 0; x < 1024; x++) {
      let u = 0, v = 1 / Math.max(.01, x * 20/1023);
      for (let y = 0; y < 512; y++) {
        const index = (y*1024 + x)*4;
        const value = Math.round(clamp(u)*65535);
        pixels[index] = value >> 8;
        pixels[index+1] = value & 255;
        if (u >= 1 || u < 0) continue;
        v += .5*dt*u*(1.5*u - 1);
        u += dt*v;
        v += .5*dt*u*(1.5*u - 1);
      }
    }
    return pixels;
  }

  const fragment = `
    precision highp float;
    varying vec2 uv;
    uniform vec2 bounds, pivot;
    uniform float unit, elevation, bank, azimuth;
    uniform sampler2D paths, grain;
    const float PI=3.14159265359;

    float noise(vec2 p) {
      return texture2D(grain, p/256.).r;
    }
    float gas(vec2 p) {
      float a = noise(p) - .5;
      p = mat2(1.79,1.13,-1.13,1.79)*p;
      a += .64*(noise(p) - .5);
      p = mat2(1.23,1.71,-1.71,1.23)*p;
      a += .44*(noise(p) - .5) + .26*(noise(p*2.13) - .5) + .18*(noise(p*4.37) - .5);
      return a;
    }

    // Projection onto the equatorial plane at an intersection of the ray
    // with the disk. Sample a continuous spiral in the plane, across the seam.
    vec3 sampleDisk(float b, float angle, vec2 dir, float order) {
      vec2 coord = vec2(b/20.,angle/(2.*PI));
      vec2 enc = texture2D(paths,(coord*vec2(1023.,511.)+.5)/vec2(1024.,512.)).rg;
      float u = dot(enc,vec2(256.,1.))/257.;
      if (u < .048 || u > .41) return vec3(0.);
      float r = 1./u;
      vec2 plane = vec2(dir.x*sin(angle),cos(angle)/cos(elevation));
      float twist = 2.9*log(r) + azimuth;
      vec2 rotated = mat2(cos(twist),sin(twist),-sin(twist),cos(twist))*plane;
      float whirl = gas(rotated * (1.1*r));
      float radial = log(r)*50. + .9*whirl;
      float streak = gas(vec2(radial,rotated.x*3.4))*.9;
      float dust = gas(vec2(radial*4.2,rotated.y*8.));
      float heat = pow(3.15*u,1.67) * smoothstep(2.68,3.34,r) * (1.-smoothstep(10.,20.,r));
      float boost = 1. - .32*dir.x*sqrt(2.68*u);
      float light = heat*boost*exp(whirl*1.22+streak*.69+dust*.25);
      float pink = smoothstep(.05,.94,heat + .18 - .28*dir.x + .24*whirl);
      vec3 color = mix(vec3(.3,.14,1.),vec3(1.,.17,.52),pink);
      color += vec3(.64,.69,.4)*smoothstep(.36,1.64,light);
      return color * light * (3.15 - order*1.24);
    }

    void main() {
      vec2 px = (uv - pivot)*bounds;
      vec2 p = mat2(cos(bank),-sin(bank),sin(bank),cos(bank))*px/unit;
      float b = max(length(p),.0001);
      if (b > 20.0) { gl_FragColor=vec4(0.); return; }
      vec2 dir = p/b;
      float angle = atan(sin(elevation),-dir.y*cos(elevation));
      float horizon = 2.59808;
      float distanceToRing = abs(b-horizon);
      float outside = smoothstep(horizon-.01,horizon+.01,b);
      float approaching = 1.-.44*p.x/max(b,2.6);
      float fog = exp(-abs(p.y)*.95-b*.18);
      float halo = exp(-distanceToRing*.84);
      float inner = smoothstep(1.92,2.95,b);
      vec3 rgb = vec3(.28,.11,.59)*fog*inner + vec3(.42,.072,.29)*halo*.32*approaching*inner;
      rgb += sampleDisk(b,angle,dir,0.);
      if (b > 2.43 && b < 5.9) rgb += sampleDisk(b,angle+PI,dir,1.);
      float ring = exp(-distanceToRing*7.)*.18 + exp(-distanceToRing*42.)*.86;
      rgb += vec3(1.,.48,.84)*ring*approaching*smoothstep(-.55,.6,dir.y);
      // A dusty outer halo and diffuse light reflected along the disk.
      float haze = gas(p*.63 + vec2(azimuth*.12,5.1));
      rgb += vec3(.22,.083,.47)*exp(-.24*abs(p.y)-b*.13)*max(.0,.32+haze)*outside;
      float veil = abs(p.y + elevation*2.84);
      rgb += vec3(.92,.33,.62)*exp(-veil*2.6-b*.31)*approaching;
      rgb += vec3(.85,.55,.93)*exp(-veil*12.-b*.25);
      rgb = (1.-exp(-rgb))*(1.-smoothstep(16.,20.,b));
      float alpha = max(1.-outside,max(rgb.r,max(rgb.g,rgb.b)));
      gl_FragColor = vec4(rgb,alpha);
    }
  `;

  function renderer(gl) {
    const program = gl.createProgram();
    function attach(type, source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    attach(gl.VERTEX_SHADER,`
      attribute vec2 position;
      varying vec2 uv;
      void main(){ uv = position*.5+.5; gl_Position=vec4(position,0.,1.); }
    `);
    attach(gl.FRAGMENT_SHADER,fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    const uniform = name => gl.getUniformLocation(program,name);
    const location = gl.getAttribLocation(program,'position');
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location,2,gl.FLOAT,false,0,0);
    function texture(id,name,w,h,data,wrap) {
      gl.activeTexture(gl.TEXTURE0+id);
      gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
      gl.uniform1i(uniform(name),id);
    }
    texture(0,'paths',1024,512,orbits(),gl.CLAMP_TO_EDGE);
    texture(1,'grain',256,256,Uint8Array.from({length:256*256*4},()=>random()*256),gl.REPEAT);
    const bounds=uniform('bounds'), pivot=uniform('pivot'), unit=uniform('unit');
    const bank=uniform('bank'), elevation=uniform('elevation'), azimuth=uniform('azimuth');
    return (w,h,x,y,scale,t) => {
      gl.viewport(0,0,disk.width,disk.height);
      gl.uniform2f(bounds,w,h);
      gl.uniform2f(pivot,x/w,1.-y/h);
      gl.uniform1f(unit,scale);
      gl.uniform1f(bank,.47-.4*t);
      gl.uniform1f(elevation,.28-.2*t);
      gl.uniform1f(azimuth,-t*1.3);
      gl.drawArrays(gl.TRIANGLES,0,3);
    };
  }

  const stars = Array.from({length:11000}, () => ({
    x:(random()-.5)*2.4, y:(random()-.5)*1.9, z:random()*2.25+.12,
    light:random()**5, hue:Math.floor(random()*3)
  }));
  const colors = ['#ffe3fb','#d2c7ff','#ff96d3'];
  const sprites = colors.map(color => {
    const sprite=document.createElement('canvas');
    sprite.width=sprite.height=64;
    const lens=sprite.getContext('2d');
    const light=lens.createRadialGradient(32,32,0,32,32,32);
    light.addColorStop(0,'white');
    light.addColorStop(.085,color);
    light.addColorStop(.15,color+'82');
    light.addColorStop(.45,color+'1f');
    light.addColorStop(1,color+'00');
    lens.fillStyle=light;
    lens.fillRect(0,0,64,64);
    return sprite;
  });
  function drawStars(w,h,x,y,t) {
    const size = Math.max(w,h*.81);
    ctx.clearRect(0,0,w,h);
    const n = Math.min(stars.length, Math.round(10100*w*h/(size*size)));
    const spread = Math.min(1.05,Math.max(.62,w/1250));
    for (let i=0;i<n;i++) {
      const star=stars[i];
      const z=star.z-t*.57;
      if (z<=.035) continue;
      const sx=x+size*(star.x-.045*t)/z;
      const sy=y+size*(star.y+.06*t)/z;
      if (sx < -12 || sx > w+12 || sy < -12 || sy > h+12) continue;
      const width=Math.min(2.33,(1.12+star.light*.93)/z)*spread;
      ctx.globalAlpha=(.58+star.light*.42)*clamp((z-.035)*6);
      if (star.light>.88 || width>1.38) {
        const extent=width*(star.light>.91 ? 4.8 : 3.2);
        ctx.drawImage(sprites[star.hue],sx-extent,sy-extent,extent*2,extent*2);
      } else {
        ctx.fillStyle=colors[star.hue];
        ctx.fillRect(sx-width/2,sy-width/2,width,width);
      }
    }
    // A much closer layer crossing the camera. Project the two ends of
    // a short exposure to give the nearest motes a hint of radial motion.
    ctx.lineCap='round';
    for (let i=0; i<450; i++) {
      const star=stars[i];
      const z=star.z*.63-.88*t;
      if (z<=.08 || z>1.12) continue;
      const rx=star.x*size*.49, ry=star.y*size*.42;
      const sx=x+rx/z, sy=y+ry/z;
      if (sx<0 || sx>w || sy<0 || sy>h) continue;
      ctx.globalAlpha=(.38+star.light*.62)*Math.sin((z-.08)/1.04*Math.PI);
      ctx.strokeStyle=colors[star.hue];
      ctx.lineWidth=Math.min(1.6,.45/z)*spread;
      ctx.beginPath();
      ctx.moveTo(sx,sy);
      ctx.lineTo(x+rx/(z+.009),y+ry/(z+.009));
      ctx.stroke();
    }
    ctx.globalAlpha=1;
  }

  // The WebP is a neutral-angle render of the same disk. It shares the
  // projection and the live star field if WebGL is unavailable or lost.
  let paint, frame, active=false, moving=false, settle, still;
  function fallback() {
    paint=null;
    if (still) return;
    still=new Image();
    still.onload=schedule;
    still.src='assets/orbit.webp';
  }
  function size(canvas,w,h,max) {
    const d=Math.min(devicePixelRatio || 1,2,Math.sqrt(max/(w*h)));
    const width=Math.round(w*d), height=Math.round(h*d);
    if (canvas.width!==width || canvas.height!==height) {
      canvas.width=width;
      canvas.height=height;
    }
  }
  function draw() {
    frame=0;
    if (!active || document.hidden) return;
    const w=sky.clientWidth, h=sky.clientHeight, height=disk.clientHeight;
    if (!w || !h || !height) return;
    const narrow=compact.matches;
    const center=height*(narrow ? .64 : .5);
    const y=disk.getBoundingClientRect().top+center;
    const t=calm.matches ? .5 : ease(clamp(.5+(.5*innerHeight-y)/(innerHeight+height*.72)));
    const x=w/2 + (narrow?0:Math.min(w,1450)*.245);
    const scale=Math.min(w*(narrow ? .065 : .0275),height*.053)/(1.56-1.12*t);
    const projectionY=center+(t-.5)*height*.36;
    size(sky,w,h,2100000);
    ctx.setTransform(sky.width/w,0,0,sky.height/h,0,0);
    drawStars(w,h,x,h-height+projectionY,t);
    if (paint===undefined) {
      const gl=disk.getContext('webgl',{antialias:false,depth:false,alpha:true});
      paint=gl && renderer(gl);
      if (!paint) fallback();
    }
    if (paint) {
      const dw=disk.clientWidth;
      size(disk,dw,height,moving ? 245000 : 1400000);
      paint(dw,height,x-(w-dw),projectionY,scale,t);
    } else if (still?.naturalWidth) {
      ctx.save();
      ctx.translate(x,h-height+projectionY);
      ctx.rotate((t-.5)*.4);
      ctx.drawImage(still,-20*scale,-12*scale,40*scale,24*scale);
      ctx.restore();
    }
  }
  function schedule() {
    if (active && !frame && !document.hidden) frame=requestAnimationFrame(draw);
  }
  function scroll() {
    if (!active || calm.matches) return;
    // Keep sampling responsive on integrated and software renderers. Resolve
    // the finest dust lanes at full density as soon as the camera comes to rest.
    moving=true;
    schedule();
    clearTimeout(settle);
    settle=setTimeout(() => { moving=false; schedule(); },130);
  }
  disk.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    fallback();
    schedule();
  });
  disk.addEventListener('webglcontextrestored',()=>{
    paint=undefined;
    schedule();
  });
  new ResizeObserver(schedule).observe(scene);
  new IntersectionObserver(entries=>{
    active=entries[entries.length-1].isIntersecting;
    schedule();
  },{rootMargin:'90px'}).observe(scene);
  document.addEventListener('visibilitychange',schedule);
  calm.addEventListener('change',schedule);
  window.addEventListener('resize',schedule);
  window.addEventListener('scroll',scroll,{passive:true});
})();
