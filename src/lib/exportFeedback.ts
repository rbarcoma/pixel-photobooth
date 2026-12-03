export function isActionCancelled(error:unknown):boolean {
 return typeof error==='object'&&error!==null&&'name' in error&&error.name==='AbortError';
}

/** A resolved share promise on Windows can mean the picker only opened. */
export function requiresShareConfirmation(platform:string):boolean {
 return /win/i.test(platform);
}

export async function shareImage(navigator:Partial<Pick<Navigator,'share'|'canShare'>>,file:File):Promise<'shared'|'cancelled'|'unsupported'> {
 if(!navigator.share||(navigator.canShare&&!navigator.canShare({files:[file]})))return 'unsupported';
 try{
  // Invoke immediately inside the click handler to preserve user activation.
  await navigator.share({title:'My Pixel Booth moment',text:'Made with Pixel Booth',files:[file]});
  return 'shared';
 }catch(error){if(isActionCancelled(error))return 'cancelled';throw error;}
}
