export const SMM_PUBLISH_JOB = 'smm.publish';
export const SMM_PROCESS_CONTENT_JOB = 'smm.content.process';

export const publishDedupeKey = (postId: string) => `smm:post:${postId}:publish`;
export const processContentDedupeKey = (contentItemId: string) => `smm:content:${contentItemId}:process`;
