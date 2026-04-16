// Splash screen — WebGL Three.js wave animation with Star4you branding
import { useRouter } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useRef, useState } from "react";
import { Animated, Dimensions, StyleSheet, View, Text } from "react-native";
import { WebView } from "react-native-webview";

SplashScreen.preventAutoHideAsync();

const { width: W, height: H } = Dimensions.get("window");

const SPLASH_HTML = `<!DOCTYPE html>
<html><head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>
@import url('https://fonts.googleapis.com/css?family=Dosis:400,700|Roboto:100');
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:100%;height:100%;overflow:hidden;background:#000;font-family:'Dosis',sans-serif}
canvas{display:block;position:absolute;top:0;left:0;right:0;bottom:0}
.overlay{position:absolute;top:0;left:0;right:0;bottom:0;z-index:10;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none}
.title{color:#fff;font-size:2.8rem;font-weight:700;text-transform:uppercase;letter-spacing:.08em;opacity:0;animation:fadeUp 2s .4s forwards}
.title span{color:gold}
.subtitle{color:gold;font-size:.85rem;font-weight:400;letter-spacing:.12em;opacity:0;animation:fadeUp 2s 2.8s forwards;margin-top:12px}
.copyright{position:absolute;bottom:20px;color:rgba(128,128,128,0.6);font:100 12px/1.5 Roboto;text-align:center;width:100%;opacity:0;animation:fadeUp 1.5s 3.5s forwards}
.copyright a{color:rgba(128,128,128,0.6);text-decoration:none;border-bottom:1px solid rgba(128,128,128,0.3)}
@keyframes fadeUp{0%{opacity:0;transform:translateY(20px)}100%{opacity:.85;transform:translateY(0)}}
</style>
</head><body>
<div class="overlay">
<div class="title">Star<span>4you</span></div>
<div class="subtitle">Give more than a gift… give a star</div>
<div class="copyright">@ <a href="https://starnomina.tn/">starnomina.tn</a></div>
</div>
<canvas id="c"></canvas>
<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
<script>
class Plane{constructor(){this.uniforms={time:{type:'f',value:0}};this.mesh=new THREE.Mesh(new THREE.PlaneGeometry(256,256,256,256),new THREE.RawShaderMaterial({uniforms:this.uniforms,vertexShader:\`
attribute vec3 position;uniform mat4 projectionMatrix;uniform mat4 modelViewMatrix;uniform float time;varying vec3 vPosition;
mat4 rotX(float r){return mat4(1,0,0,0,0,cos(r),-sin(r),0,0,sin(r),cos(r),0,0,0,0,1);}
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
vec3 fade(vec3 t){return t*t*t*(t*(t*6.0-15.0)+10.0);}
float cnoise(vec3 P){vec3 Pi0=floor(P);vec3 Pi1=Pi0+vec3(1.0);Pi0=mod289(Pi0);Pi1=mod289(Pi1);vec3 Pf0=fract(P);vec3 Pf1=Pf0-vec3(1.0);
vec4 ix=vec4(Pi0.x,Pi1.x,Pi0.x,Pi1.x);vec4 iy=vec4(Pi0.yy,Pi1.yy);vec4 iz0=Pi0.zzzz;vec4 iz1=Pi1.zzzz;
vec4 ixy=permute(permute(ix)+iy);vec4 ixy0=permute(ixy+iz0);vec4 ixy1=permute(ixy+iz1);
vec4 gx0=ixy0*(1.0/7.0);vec4 gy0=fract(floor(gx0)*(1.0/7.0))-0.5;gx0=fract(gx0);vec4 gz0=vec4(0.5)-abs(gx0)-abs(gy0);vec4 sz0=step(gz0,vec4(0.0));gx0-=sz0*(step(0.0,gx0)-0.5);gy0-=sz0*(step(0.0,gy0)-0.5);
vec4 gx1=ixy1*(1.0/7.0);vec4 gy1=fract(floor(gx1)*(1.0/7.0))-0.5;gx1=fract(gx1);vec4 gz1=vec4(0.5)-abs(gx1)-abs(gy1);vec4 sz1=step(gz1,vec4(0.0));gx1-=sz1*(step(0.0,gx1)-0.5);gy1-=sz1*(step(0.0,gy1)-0.5);
vec3 g000=vec3(gx0.x,gy0.x,gz0.x);vec3 g100=vec3(gx0.y,gy0.y,gz0.y);vec3 g010=vec3(gx0.z,gy0.z,gz0.z);vec3 g110=vec3(gx0.w,gy0.w,gz0.w);
vec3 g001=vec3(gx1.x,gy1.x,gz1.x);vec3 g101=vec3(gx1.y,gy1.y,gz1.y);vec3 g011=vec3(gx1.z,gy1.z,gz1.z);vec3 g111=vec3(gx1.w,gy1.w,gz1.w);
vec4 norm0=taylorInvSqrt(vec4(dot(g000,g000),dot(g010,g010),dot(g100,g100),dot(g110,g110)));g000*=norm0.x;g010*=norm0.y;g100*=norm0.z;g110*=norm0.w;
vec4 norm1=taylorInvSqrt(vec4(dot(g001,g001),dot(g011,g011),dot(g101,g101),dot(g111,g111)));g001*=norm1.x;g011*=norm1.y;g101*=norm1.z;g111*=norm1.w;
float n000=dot(g000,Pf0);float n100=dot(g100,vec3(Pf1.x,Pf0.yz));float n010=dot(g010,vec3(Pf0.x,Pf1.y,Pf0.z));float n110=dot(g110,vec3(Pf1.xy,Pf0.z));
float n001=dot(g001,vec3(Pf0.xy,Pf1.z));float n101=dot(g101,vec3(Pf1.x,Pf0.y,Pf1.z));float n011=dot(g011,vec3(Pf0.x,Pf1.yz));float n111=dot(g111,Pf1);
vec3 fade_xyz=fade(Pf0);vec4 n_z=mix(vec4(n000,n100,n010,n110),vec4(n001,n101,n011,n111),fade_xyz.z);vec2 n_yz=mix(n_z.xy,n_z.zw,fade_xyz.y);
return 2.2*mix(n_yz.x,n_yz.y,fade_xyz.x);}
void main(){vec3 up=(rotX(radians(90.0))*vec4(position,1.0)).xyz;float s1=sin(radians(up.x/128.0*90.0));vec3 np=up+vec3(0,0,time*-30.0);
float n1=cnoise(np*0.08);float n2=cnoise(np*0.06);float n3=cnoise(np*0.4);
vec3 fp=up+vec3(0,n1*s1*8.0+n2*s1*8.0+n3*(abs(s1)*2.0+0.5)+pow(s1,2.0)*40.0,0);
vPosition=fp;gl_Position=projectionMatrix*modelViewMatrix*vec4(fp,1.0);}\`,
fragmentShader:\`precision highp float;varying vec3 vPosition;void main(){float o=(96.0-length(vPosition))/256.0*0.6;gl_FragColor=vec4(0.6,0.6,0.6,o);}\`,
transparent:true}));this.time=.75}
render(dt){this.uniforms.time.value+=dt*this.time}}
const c=document.getElementById('c'),r=new THREE.WebGLRenderer({antialias:false,canvas:c}),
s=new THREE.Scene(),cam=new THREE.PerspectiveCamera(19,innerWidth/innerHeight,1,10000),
clk=new THREE.Clock(),p=new Plane();
r.setSize(innerWidth,innerHeight);r.setClearColor(0x000000,1);
cam.position.set(0,26,128);cam.lookAt(new THREE.Vector3(0,20,-40));
s.add(p.mesh);
window.onresize=()=>{c.width=innerWidth;c.height=innerHeight;cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();r.setSize(innerWidth,innerHeight)};
(function loop(){p.render(clk.getDelta());r.render(s,cam);requestAnimationFrame(loop)})();
</script></body></html>`;

export default function Splash() {
  const router = useRouter();
  const overlayOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let isMounted = true;
    const go = async () => {
      try { await SplashScreen.hideAsync(); } catch {}
      await new Promise((r) => setTimeout(r, 5000));
      if (!isMounted) return;
      Animated.timing(overlayOpacity, { toValue: 0, duration: 400, useNativeDriver: true }).start(() => {
        if (isMounted) router.replace("/login");
      });
    };
    go();
    return () => { isMounted = false; };
  }, [router]);

  return (
    <View style={styles.container}>
      <WebView
        source={{ html: SPLASH_HTML }}
        style={StyleSheet.absoluteFillObject}
        javaScriptEnabled
        domStorageEnabled
        scrollEnabled={false}
        bounces={false}
        originWhitelist={["*"]}
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction={false}
      />
      {/* Fade-out overlay */}
      <Animated.View style={[StyleSheet.absoluteFillObject, { backgroundColor: "#000", opacity: overlayOpacity }]} pointerEvents="none">
        {/* Brief black overlay that fades once WebView loads */}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },
});
