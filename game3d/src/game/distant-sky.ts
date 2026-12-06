import * as T from 'three'

function cirrus() {
  const width=256, height=128
  const data=new Uint8Array(width*height)
  function noise(u:number,v:number,cx:number,cy:number) {
    const x=u*cx,y=v*cy,a=Math.floor(x),b=Math.floor(y)
    const sx=T.MathUtils.smoothstep(x-a,0,1),sy=T.MathUtils.smoothstep(y-b,0,1)
    function value(i:number,j:number) {
      let h=Math.imul((i+cx)%cx+31,374761393)^Math.imul(j+59,668265263)^cx
      h=Math.imul(h^(h>>>13),1274126177)
      return ((h^(h>>>16))>>>0)/4294967295
    }
    return T.MathUtils.lerp(T.MathUtils.lerp(value(a,b),value(a+1,b),sx),
      T.MathUtils.lerp(value(a,b+1),value(a+1,b+1),sx),sy)
  }
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const u=x/width,v=y/height
    const field=noise(u,v,6,17)*.57+noise(u,v,13,35)*.27+noise(u,v,31,51)*.11+noise(u,v,57,67)*.05
    data[y*width+x]=Math.round(255*T.MathUtils.smoothstep(field,.46,.74))
  }
  const texture=new T.DataTexture(data,width,height,T.RedFormat)
  texture.wrapS=T.RepeatWrapping
  texture.minFilter=texture.magFilter=T.LinearFilter
  texture.needsUpdate=true
  return texture
}

/** Draw the source panorama after opaque depth, without six startup cube draws. */
export function installDistantSky(scene: T.Scene, panorama: T.DataTexture) {
  const geometry = new T.BoxGeometry(1, 1, 1)
  geometry.deleteAttribute('normal')
  geometry.deleteAttribute('uv')
  const rotation = new T.Matrix3().setFromMatrix4(new T.Matrix4().makeRotationFromEuler(scene.backgroundRotation)).transpose()
  const hazeTexture = cirrus()
  const material = new T.ShaderMaterial({
    name: 'Distant afternoon sky',
    side: T.BackSide, depthWrite: false, depthTest: true, fog: false,
    uniforms: {
      panorama: { value: panorama },
      hazeTexture: { value: hazeTexture },
      backgroundRotation: { value: rotation },
      backgroundIntensity: { value: scene.backgroundIntensity },
    },
    vertexShader: T.ShaderLib.backgroundCube.vertexShader,
    fragmentShader: `
      #include <common>
      uniform sampler2D panorama;
      uniform sampler2D hazeTexture;
      uniform mat3 backgroundRotation;
      uniform float backgroundIntensity;
      varying vec3 vWorldDirection;
      void main() {
        vec3 direction = normalize(backgroundRotation * vWorldDirection);
        vec2 skyUv=equirectUv(direction);
        gl_FragColor = texture2D(panorama, skyUv);
        float veil=texture2D(hazeTexture,skyUv+vec2(.21,-.025)).r;
        float layer=smoothstep(.025,.18,direction.y)*(1.-smoothstep(.50,.82,direction.y));
        gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.88,.86,.76),veil*layer*.32);
        gl_FragColor.rgb *= backgroundIntensity;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  const dome = new T.Mesh(geometry, material)
  dome.frustumCulled = false
  dome.renderOrder = 10000
  dome.matrixAutoUpdate = false
  dome.onBeforeRender = (_r, _s, c) => {
    const extent = c instanceof T.OrthographicCamera ? Math.max(c.right - c.left, c.top - c.bottom) * 3 : 1
    dome.matrixWorld.makeScale(extent, extent, extent).copyPosition(c.matrixWorld)
  }
  scene.add(dome)
  return () => {
    scene.remove(dome)
    geometry.dispose()
    material.dispose()
    hazeTexture.dispose()
  }
}
