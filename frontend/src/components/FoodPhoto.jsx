import {useEffect,useState} from "react";
const base="https://www.themealdb.com";
const normalize=s=>String(s||"").trim().toLowerCase();
const aliases={eggs:"egg",tomatoes:"tomato",potatoes:"potato",onions:"onion",carrots:"carrot",bananas:"banana",apples:"apple","chicken breasts":"chicken breast"};
const known={"french toast":["Frenchtoast.jpg","jspatchwork","CC BY 2.0"],"toast":["Toast-2.jpg","Rainer Zenz","CC BY-SA 3.0"]};
export default function FoodPhoto({name,recipe=false,compact=false}){
 const source=recipe?known[normalize(name)]:null;
 const [photo,setPhoto]=useState("");const [failed,setFailed]=useState(false);
 useEffect(()=>{setFailed(false);setPhoto("");const n=normalize(name);if(!n)return;
 if(!recipe){setPhoto(base+"/images/ingredients/"+encodeURIComponent((aliases[n]||n).replace(/\s+/g,"_"))+".png");return;}
 if(source){setPhoto("https://commons.wikimedia.org/wiki/Special:FilePath/"+encodeURIComponent(source[0])+"?width=480");return;}
 const controller=new AbortController();fetch(base+"/api/json/v1/1/search.php?s="+encodeURIComponent(name),{signal:controller.signal}).then(r=>r.ok?r.json():null).then(d=>{const match=d?.meals?.find(m=>normalize(m.strMeal)===n);if(match?.strMealThumb)setPhoto(match.strMealThumb);}).catch(()=>{});return()=>controller.abort();
 },[name,recipe]);
 return <div className={"food-photo "+(!photo||failed?"photo-unavailable ":"")+(recipe?"meal-photo":compact?"compact-photo":"ingredient-photo")}>{photo&&!failed?<img src={photo} alt={name} loading="lazy" onError={()=>setFailed(true)}/>:<span aria-hidden="true">{recipe?"🍽":String(name||"?").slice(0,1).toUpperCase()}</span>}{photo&&!failed&&!compact&&<a className="food-credit" href={source?"https://commons.wikimedia.org/wiki/File:"+encodeURIComponent(source[0]):base} target="_blank" rel="noreferrer">{source?source[1]+" · "+source[2]:"TheMealDB"}</a>}</div>
}