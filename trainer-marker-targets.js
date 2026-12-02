/* Circular position targets painted on the cloth in table coordinates. */
(() => {
    const colors = Object.freeze({
        white:'#f7f7f3', yellow:'#f2d21b', blue:'#174a9c', red:'#c9342f',
        purple:'#5b2d83', orange:'#e87522', green:'#26733c', maroon:'#7b2b3a',
        black:'#111111', pink:'#ff63ad'
    });
    const targets = Object.freeze({
        'bull-bands': {label:'Band Bullseye'},
        'bull-red-center': {label:'Band Bullseye · Original Red Center', fixed:true},
        'bull-fine': {label:'Fine Crosshair Bullseye'},
        'bull-bold': {label:'Bold Crosshair Bullseye'},
        'bull-score': {label:'Numbered Bullseye'},
        'bull-multicolor': {label:'Multicolor Bullseye', fixed:true},
        'dart-numbered': {label:'Dartboard · With Numbers', fixed:true},
        'dart-plain': {label:'Dartboard · Without Numbers', fixed:true}
    });
    const shapes = {circle:'Circle', square:'Square', triangle:'Triangle'};
    const has=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
    const validArt = name => has(targets,name);
    const validColor = name => has(colors,name);
    const validStyle = name => validArt(name) || has(shapes,name);
    const colorKeys = Object.keys(colors);
    const pickerValue = (style,color) => style==='circle' ? color : targets[style]?.fixed ? style : style+':'+color;
    const colorLabel = color => color[0].toUpperCase()+color.slice(1);
    function label(style,color) {
        if(targets[style]?.fixed) return targets[style].label;
        const shade = style==='bull-bands' && color==='black' ? 'Black & White' : colorLabel(color);
        return (targets[style]?.label || shapes[style])+' · '+shade;
    }
    function selection(value) {
        if(validColor(value))return {style:'circle',color:value};
        if(validArt(value)&&targets[value].fixed)return {style:value,color:'black'};
        const [style,color]=value.split(':');
        if(validStyle(style)&&!targets[style]?.fixed&&validColor(color))return {style,color};
        return {style:'circle',color:'white'};
    }
    function populate(select) {
        function group(title,styles) {
            const parent=document.createElement('optgroup');parent.label=title;
            styles.forEach(style=>{
                const swatches=targets[style]?.fixed?['black']:colorKeys;
                swatches.forEach(color=>parent.append(new Option(label(style,color),pickerValue(style,color))));
            });
            return parent;
        }
        select.replaceChildren(group('Circles',['circle']),group('Squares / Rectangles',['square']),
            group('Triangles',['triangle']),group('Band Bullseyes',['bull-bands','bull-red-center']),
            group('Crosshair Bullseyes',['bull-fine','bull-bold']),group('Numbered Bullseyes',['bull-score']),
            group('Multicolor Bullseye',['bull-multicolor']),group('Dartboards',['dart-numbered','dart-plain']));
    }

    const tau=Math.PI*2, dark='#111111', paper='#faf9f3';
    const dartValues=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
    function paint(ctx,project,style,color) {
        const ink=colors[color]||colors.black;
        const origin=project(0,0), right=project(1,0), bottom=project(0,1);
        const unit=Math.max(1,(Math.hypot(right.x-origin.x,right.y-origin.y)+Math.hypot(bottom.x-origin.x,bottom.y-origin.y))/2);
        const p=(r,a)=>project(r*Math.cos(a),r*Math.sin(a));
        function arc(r,start,end,move) {
            const steps=Math.max(1,Math.ceil(Math.abs(end-start)*16));
            for(let i=0;i<=steps;i++){
                const q=p(r,start+(end-start)*i/steps);
                if(i===0&&move)ctx.moveTo(q.x,q.y);else ctx.lineTo(q.x,q.y);
            }
        }
        function ring(inner,outer,fill,start=0,end=tau) {
            ctx.beginPath();arc(outer,start,end,true);
            if(inner)arc(inner,end,start,false);
            else if(end-start<tau)ctx.lineTo(origin.x,origin.y);
            ctx.closePath();ctx.fillStyle=fill;ctx.fill();
        }
        const disc=(r,fill)=>ring(0,r,fill);
        const edge=(r,fill,w)=>ring(r-w/2,r+w/2,fill);
        function line(x,y,X,Y,stroke,width) {
            const a=project(x,y),b=project(X,Y);
            ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
            ctx.strokeStyle=stroke;ctx.lineWidth=Math.max(.55,width*unit);ctx.stroke();
        }
        function cross(lo,hi,stroke,width) {
            for(const s of [-1,1]){
                line(s*lo,0,s*hi,0,stroke,width);
                line(0,s*lo,0,s*hi,stroke,width);
            }
        }
        function text(value,x,y,fill,size) {
            const q=project(x,y);
            ctx.fillStyle=fill;ctx.textAlign='center';ctx.textBaseline='middle';
            ctx.font='600 '+(Math.max(1,size*unit))+'px system-ui,sans-serif';
            ctx.fillText(value,q.x,q.y);
        }
        ctx.save();
        switch(style){
            case 'bull-bands':
            case 'bull-red-center': {
                const original=style==='bull-red-center', light=!original&&color==='white';
                const bands=original?dark:ink, gaps=light?dark:paper;
                disc(1,bands);disc(.94,gaps);
                ring(.70,.82,bands);ring(.45,.57,bands);
                if(original)disc(.32,'#df151c');
                edge(.21,bands,.016);edge(.083,bands,.016);cross(0,.94,bands,.016);
                break;
            }
            case 'bull-fine':
                edge(.985,ink,.030);edge(.708,ink,.022);edge(.425,ink,.014);
                cross(.425,.985,ink,.045);cross(0,.43,ink,.008);
                for(let j=1;j<=4;j++)for(const s of [-1,1]){
                    const t=s*j*.089;
                    line(t,-.022,t,.022,ink,.014);line(-.022,t,.022,t,ink,.014);
                }
                break;
            case 'bull-bold':
                for(const r of [.988,.836,.685,.098])edge(r,ink,.024);
                ring(.415,.562,ink);ring(.245,.392,ink);
                cross(0,.987,ink,.022);
                break;
            case 'bull-score': {
                const light=color==='white', rim=light?dark:paper;
                disc(1,rim);disc(.3,ink);
                for(let j=1;j<=10;j++)edge(j===10?.991:j/10,j<3?rim:ink,.016);
                for(let j=1;j<=9;j++){
                    const r=(10.5-j)/10, c=j>=8?rim:ink;
                    text(j,0,r,c,.076);text(j,0,-r,c,.076);text(j,r,0,c,.076);text(j,-r,0,c,.076);
                }
                text(10,0,0,rim,.083);break;
            }
            case 'bull-multicolor':
                disc(1,dark);disc(.982,paper);disc(.8,dark);disc(.6,'#1235e9');
                disc(.4,'#ff1723');disc(.2,'#ffe32b');break;
            case 'dart-numbered':
            case 'dart-plain': {
                const numbered=style==='dart-numbered';
                const red='#fa2536',green='#21d279', black=numbered?'#111214':'#202224';
                const pale=numbered?'#fcfaf1':'#f3e5b1',wire=numbered?'#b6bac0':'#d3cabe';
                const step=tau/20, top=-Math.PI/2, inner=.078, doubleOut=.777, doubleIn=.723, trebleOut=.493, trebleIn=.439;
                disc(1,'#131517');edge(.983,wire,numbered?.012:.016);
                for(let i=0;i<20;i++){
                    const a=top+i*step, start=a-step/2, end=a+step/2;
                    const wedge=i%2?pale:black, band=i%2?green:red;
                    ring(inner,doubleOut,wedge,start,end);
                    ring(doubleIn,doubleOut,band,start,end);
                    ring(trebleIn,trebleOut,band,start,end);
                }
                disc(inner,green);disc(.033,red);
                for(const r of [.033,inner,trebleIn,trebleOut,doubleIn,doubleOut])edge(r,wire,numbered?.008:.013);
                for(let i=0;i<20;i++){
                    const a=top+i*step, d=a-step/2, x=Math.cos(d),y=Math.sin(d);
                    line(inner*x,inner*y,(doubleOut+.01)*x,(doubleOut+.01)*y,wire,numbered?.008:.013);
                    if(numbered)text(dartValues[i],.889*Math.cos(a),.889*Math.sin(a),'#fff',.098);
                }
                break;
            }
        }
        ctx.restore();
    }
    window.BilliardsMarkerTargets=Object.freeze({colors,colorKeys,targets,validColor,validStyle,validArt,pickerValue,label,selection,populate,paint});
})();
