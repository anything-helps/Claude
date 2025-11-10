import React, { useState } from 'react';
import type { Discussion } from '../types';

interface DiscussionsSectionProps {
  clientId: string;
  getClientDiscussions: (clientId: string) => Discussion[];
  addDiscussion: (discussion: any) => string;
  addDiscussionReply: (discussionId: string, reply: any) => void;
}

export default function DiscussionsSection({ clientId, getClientDiscussions, addDiscussion, addDiscussionReply }: DiscussionsSectionProps) {
  const discussions = getClientDiscussions(clientId);
  const [showAddForm, setShowAddForm] = useState(false);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);

  const handleAddDiscussion = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    addDiscussion({
      clientId,
      author: 'Jessica Martinez',
      subject: formData.get('subject') as string,
      content: formData.get('content') as string,
      replies: []
    });

    setShowAddForm(false);
  };

  const handleAddReply = (discussionId: string, e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    addDiscussionReply(discussionId, {
      author: 'Jessica Martinez',
      content: formData.get('content') as string
    });

    setReplyingTo(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Internal Discussions</h3>
        <button
          onClick={() => setShowAddForm(true)}
          className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
        >
          + New Discussion
        </button>
      </div>

      {discussions.length === 0 ? (
        <p className="text-gray-500 dark:text-gray-400 text-center py-8">
          No discussions yet
        </p>
      ) : (
        <div className="space-y-4">
          {discussions.map((discussion) => (
            <div
              key={discussion.id}
              className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4"
            >
              <div className="flex items-start space-x-3">
                <div className="w-10 h-10 bg-primary-500 rounded-full flex items-center justify-center text-white font-semibold flex-shrink-0">
                  {discussion.author.split(' ').map(n => n[0]).join('')}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2 mb-1">
                    <span className="font-medium text-gray-900 dark:text-white">{discussion.author}</span>
                    <span className="text-sm text-gray-500 dark:text-gray-400">{discussion.date}</span>
                  </div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">{discussion.subject}</h4>
                  <p className="text-sm text-gray-700 dark:text-gray-300">{discussion.content}</p>

                  {/* Replies */}
                  {discussion.replies.length > 0 && (
                    <div className="mt-4 pl-4 border-l-2 border-gray-200 dark:border-gray-700 space-y-3">
                      {discussion.replies.map((reply) => (
                        <div key={reply.id} className="flex items-start space-x-2">
                          <div className="w-8 h-8 bg-gray-400 rounded-full flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
                            {reply.author.split(' ').map(n => n[0]).join('')}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center space-x-2 mb-1">
                              <span className="font-medium text-sm text-gray-900 dark:text-white">{reply.author}</span>
                              <span className="text-xs text-gray-500 dark:text-gray-400">{reply.date}</span>
                            </div>
                            <p className="text-sm text-gray-700 dark:text-gray-300">{reply.content}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Reply Form */}
                  {replyingTo === discussion.id ? (
                    <form onSubmit={(e) => handleAddReply(discussion.id, e)} className="mt-3">
                      <textarea
                        name="content"
                        placeholder="Write a reply..."
                        rows={2}
                        required
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm"
                      />
                      <div className="flex space-x-2 mt-2">
                        <button type="submit" className="px-3 py-1 bg-primary-500 text-white rounded text-sm hover:bg-primary-600">Reply</button>
                        <button type="button" onClick={() => setReplyingTo(null)} className="px-3 py-1 bg-gray-500 text-white rounded text-sm hover:bg-gray-600">Cancel</button>
                      </div>
                    </form>
                  ) : (
                    <button
                      onClick={() => setReplyingTo(discussion.id)}
                      className="mt-3 text-sm text-primary-600 dark:text-primary-400 hover:underline"
                    >
                      Reply
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Discussion Modal */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-lg w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">New Discussion</h3>
            <form onSubmit={handleAddDiscussion} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Subject</label>
                <input
                  type="text"
                  name="subject"
                  required
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Message</label>
                <textarea
                  name="content"
                  rows={4}
                  required
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                />
              </div>
              <div className="flex space-x-2">
                <button type="submit" className="flex-1 px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600">Post</button>
                <button type="button" onClick={() => setShowAddForm(false)} className="flex-1 px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
