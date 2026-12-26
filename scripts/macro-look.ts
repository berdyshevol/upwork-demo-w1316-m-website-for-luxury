import type { CloseUp } from "../components/mandrel/shaders";

// How beads look at ten times their size, in the enlarged strips only. At that size a hard square
// lamp, a dark neighbour or a pale rim is all one sees, so the light is softer and no two beads are quite alike.
export const MACRO: CloseUp = {
  declare: `vec3 turn;float wide;`,
  lamp: `c+=vec3(3.9,3.77,3.58)*box(d,turn,vec2(.46,.30)*wide,s+.30)/(1.+r*2.2);
  c+=vec3(1.5,1.57,1.7)*box(d,normalize(side(-1.75,.32)+(turn-key())*.8),vec2(.10,1.25),s+.20)/(1.+r*2.);
  c+=vec3(.75,.8,.9)*box(d,normalize(vec3(-.25,.8,-1.)+(turn-key())),vec2(1.1,.10),s+.30)/(1.+r*2.);`,
  bead: `
  vec3 t3=vec3(sin(seed*7.1),sin(seed*3.7+1.),sin(seed*5.3+2.));turn=normalize(key()+vec3(.13,.07,.10)*t3);wide=1.+.14*sin(seed*9.7);
  if(kind==0.){N=normalize(N+.045*(vec3(noise(q*1.5+seed),noise(q*1.5+seed+9.),noise(q*1.5+seed+19.))-.5));base*=1.+.05*t3.y;base=mix(base,base*vec3(1.02,.985,.95),t3.z*.5+.5);}`,
  // A neighbour's reflection melts into the room behind it instead of ending in a dark oval.
  neighbour: `vec3 m=near.xyz-P;float along=dot(m,R),off=sqrt(max(dot(m,m)-along*along,0.))/near.w;deep=mix(deep,1.,.55);
    seen=mix(env(R,r+.1)*.8,(p>0.?c*env(r2,r+.12):c*irr(n)*1.5+env(r2,.1)*.06)*deep,smoothstep(1.,kind==0.?.72:.55,off));`,
  rim: `.042+.16*fr`,
  // Matte stone and clay mirror nothing: a broad sheen, a trace of grain and a velvet edge.
  matte: `float n2=noise((P-vC.xyz)*9.+seed);c=base*lit*ao*(.90+.14*f+.08*n2)+vec3(.95,.97,1.)*ao*(.030*pow(spec,3.)+.055*pow(wrap,9.)+.030*pow(g,3.)*(.4+.6*wrap));`,
  // Nearly straight silk: planes across the bead, fine threads inside them, one soft bright line.
  tiger: `
      vec3 f=normalize(vec3(.9,.42+.3*sin(seed),.34*cos(seed*1.3))),e1=normalize(cross(f,vec3(.2,.1,1.))),e2=cross(f,e1);
      float s=dot(q,f)+.05*(noise(q*1.3+seed)-.5),w1=noise(vec3(s*3.4+seed,dot(q,e1)*.35,seed)),w2=noise(vec3(s*11.+seed*2.,dot(q,e1)*.7,seed+3.)),w3=noise(vec3(s*46.,dot(q,e1)*1.6+seed,dot(q,e2)*1.6));
      b=mix(vec3(.080,.032,.012),base*1.12,smoothstep(.22,.74,w1*.68+w2*.32))*(.80+.40*w3);
      vec3 fib=G*e1.x+X*e1.y+U*e1.z;float hd=dot(fib,normalize(V+K));b*=.72+1.35*pow(1.-hd*hd,9.);b+=vec3(.20,.10,.028)*pow(1.-hd*hd,40.)*(.5+w2);thru*=.25;`,
};
