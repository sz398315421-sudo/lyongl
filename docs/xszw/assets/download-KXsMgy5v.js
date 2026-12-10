function n(o,c){const t=URL.createObjectURL(o),e=document.createElement("a");e.href=t,e.download=c,e.click(),setTimeout(()=>URL.revokeObjectURL(t),3e4)}export{n as d};
