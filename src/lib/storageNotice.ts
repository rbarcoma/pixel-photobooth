export const STORAGE_NOTICE_KEY='pixel-booth-cookie-choice';
export const STORAGE_NOTICE_EVENT='pixel-booth:show-storage-notice';
type NoticeStorage=Pick<Storage,'getItem'|'setItem'|'removeItem'>;
type StorageProvider=()=>NoticeStorage;
const browserStorage=()=>window.localStorage;

export function hasStorageAcknowledgement(storage:StorageProvider=browserStorage){
 try{return ['acknowledged','essential','preferences'].includes(storage().getItem(STORAGE_NOTICE_KEY)||'');}catch{return false;}
}
export function acknowledgeStorageNotice(storage:StorageProvider=browserStorage){
 try{storage().setItem(STORAGE_NOTICE_KEY,'acknowledged');return true;}catch{return false;}
}
export function resetStorageAcknowledgement(storage:StorageProvider=browserStorage){
 try{storage().removeItem(STORAGE_NOTICE_KEY);}catch{/* Restricted storage must not break the page. */}
 if(typeof window!=='undefined')window.dispatchEvent(new Event(STORAGE_NOTICE_EVENT));
}
