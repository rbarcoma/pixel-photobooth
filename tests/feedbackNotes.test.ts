import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {FeedbackNotes} from '../src/components/FeedbackNotes';
import type {FeedbackRecord} from '../src/lib/types';

const note=(id:string,message:string):FeedbackRecord=>({
 id,name:`Visitor ${id}`,message,rating:5,likes:0,createdAt:'2026-12-03T12:00:00Z',
});
const render=(reviews:FeedbackRecord[])=>renderToStaticMarkup(createElement(FeedbackNotes,{reviews,onLike:()=>{}}));

test('feedback displays exactly one card and one like button per saved note',()=>{
 const reviews=[note('1','First lovely note'),note('2','Second lovely note'),note('3','Third lovely note')];
 for(const items of [reviews.slice(0,1),reviews]){
  const markup=render(items);
  assert.equal((markup.match(/class="review-note"/g)??[]).length,items.length);
  assert.equal((markup.match(/title="Like this comment"/g)??[]).length,items.length);
  for(const item of items){
   // Check the visible message, excluding its tooltip attribute.
   assert.equal(markup.split(`>“${item.message}”</p>`).length-1,1);
  }
 }
});

test('different visitors can leave identical messages without losing a note',()=>{
 const markup=render([note('1','Love the booth!'),note('2','Love the booth!')]);
 assert.equal((markup.match(/class="review-note"/g)??[]).length,2);
 assert.ok(markup.includes('Visitor 1'));
 assert.ok(markup.includes('Visitor 2'));
});
