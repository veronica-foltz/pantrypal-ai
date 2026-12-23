import {useEffect,useState} from "react";
const base="https://www.themealdb.com";
const normalize=s=>String(s||"").trim().toLowerCase();
const aliases={eggs:"egg",tomatoes:"tomato",potatoes:"potato",onions:"onion",carrots:"carrot",bananas:"banana",apples:"apple","chicken breasts":"chicken breast"};
export default function FoodPhoto({name,recipe=false,compact=false}){
 const [photo,setPhoto]=useState("");const [failed,setFailed]=useState(false);
 useEffect(()=>{setFailed(false);setPhoto("");const n=normalize(name);if(!n)return;
 if(!recipe){setPhoto(base+"/images/ingredients/"+encodeURIComponent((aliases[n]||n).replace(/\s+/g,"_"))+".png");return;}
 const controller=new AbortController();fetch(base+"/api/json/v1/1/search.php?s="+encodeURIComponent(name),{signal:controller.signal}).then(r=>r.ok?r.json():null).then(d=>{const match=d?.meals?.find(m=>normalize(m.strMeal)===n);if(match?.strMealThumb)setPhoto(match.strMealThumb);}).catch(()=>{});return()=>controller.abort();
 },[name,recipe]);
 return <div className={"food-photo "+(recipe?"meal-photo":compact?"compact-photo":"ingredient-photo")}>{photo&&!failed?<img src={photo} alt={name} loading="lazy" onError={()=>setFailed(true)}/>:<span aria-hidden="true">{recipe?"🍽":String(name||"?").slice(0,1).toUpperCase()}</span>}{photo&&!failed&&!compact&&<a className="food-credit" href={base} target="_blank" rel="noreferrer">TheMealDB</a>}</div>
}