import { RefreshIcon } from "shivanya-ui";
import "./refresh-glyph.css";
export function RefreshGlyph({size=16,spinning=false}:{size?:number;spinning?:boolean}){
  return <span className="management-refresh-glyph" data-spinning={spinning} aria-hidden="true" style={{width:size,height:size,flexBasis:size}}><RefreshIcon size={size} decorative/></span>;
}
