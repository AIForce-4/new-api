/*
Copyright (C) 2025 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import React, { useEffect, useState, useContext, useMemo } from 'react';
import {
  Button,
  Modal,
  Empty,
  Tabs,
  TabPane,
  Timeline,
} from '@douyinfe/semi-ui';
import { useTranslation } from 'react-i18next';
import { getRelativeTime } from '../../helpers';
import { marked, Renderer } from 'marked';
import {
  IllustrationNoContent,
  IllustrationNoContentDark,
} from '@douyinfe/semi-illustrations';
import { StatusContext } from '../../context/Status';
import { Bell, Megaphone } from 'lucide-react';

const escapeHtml = (value) =>
  String(value || '').replace(/[&<>"']/g, (character) => {
    const replacements = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return replacements[character];
  });

const NoticeModal = ({
  visible,
  onClose,
  isMobile,
  homeNoticeOverride = null,
  previewMode = false,
  defaultTab = 'inApp',
  unreadKeys = [],
}) => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState(defaultTab);
  const [imagePreview, setImagePreview] = useState(null);

  const [statusState] = useContext(StatusContext);

  const announcements = statusState?.status?.announcements || [];
  const homeNotice = homeNoticeOverride || statusState?.status?.home_notice;
  const noticeRenderer = useMemo(() => {
    const renderer = new Renderer();
    renderer.image = (href, title, text) => {
      const safeCaption = escapeHtml(text);
      const titleAttribute = title ? ` title="${escapeHtml(title)}"` : '';
      return `<span class="notice-modal__image-figure"><img src="${escapeHtml(href)}" alt="${safeCaption}"${titleAttribute}/>${safeCaption ? `<span class="notice-modal__image-caption">${safeCaption}</span>` : ''}</span>`;
    };
    return renderer;
  }, []);
  const noticeContent = useMemo(
    () =>
      marked.parse(homeNotice?.content || '', {
        breaks: true,
        renderer: noticeRenderer,
      }),
    [homeNotice?.content, noticeRenderer],
  );
  const qrCodeImageURL = homeNotice?.qr_code_image_url?.trim() || '';
  const qrCodeCaption =
    homeNotice?.qr_code_caption?.trim() || t('微信扫码添加客服');

  const unreadSet = useMemo(() => new Set(unreadKeys), [unreadKeys]);

  const getKeyForItem = (item) =>
    `${item?.publishDate || ''}-${(item?.content || '').slice(0, 30)}`;

  const processedAnnouncements = useMemo(() => {
    return (announcements || []).slice(0, 20).map((item) => {
      const pubDate = item?.publishDate ? new Date(item.publishDate) : null;
      const absoluteTime =
        pubDate && !isNaN(pubDate.getTime())
          ? `${pubDate.getFullYear()}-${String(pubDate.getMonth() + 1).padStart(2, '0')}-${String(pubDate.getDate()).padStart(2, '0')} ${String(pubDate.getHours()).padStart(2, '0')}:${String(pubDate.getMinutes()).padStart(2, '0')}`
          : item?.publishDate || '';
      return {
        key: getKeyForItem(item),
        type: item.type || 'default',
        time: absoluteTime,
        content: item.content,
        extra: item.extra,
        relative: getRelativeTime(item.publishDate),
        isUnread: unreadSet.has(getKeyForItem(item)),
      };
    });
  }, [announcements, unreadSet]);

  const handleCloseTodayNotice = () => {
    if (!previewMode) {
      const today = new Date().toDateString();
      localStorage.setItem('notice_close_date', today);
    }
    onClose();
  };

  const handleNoticeContentClick = (event) => {
    if (event.target instanceof HTMLImageElement) {
      setImagePreview({
        src: event.target.currentSrc || event.target.src,
        alt: event.target.alt,
      });
    }
  };

  useEffect(() => {
    if (visible) {
      setActiveTab(defaultTab);
    }
  }, [defaultTab, visible]);

  const renderMarkdownNotice = () => {
    if (!noticeContent && !qrCodeImageURL) {
      return (
        <div className='py-12'>
          <Empty
            image={
              <IllustrationNoContent style={{ width: 150, height: 150 }} />
            }
            darkModeImage={
              <IllustrationNoContentDark style={{ width: 150, height: 150 }} />
            }
            description={t('暂无公告')}
          />
        </div>
      );
    }

    return (
      <div
        className={[
          'notice-modal__layout',
          !noticeContent ? 'notice-modal__layout--qr-only' : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {noticeContent ? (
          <Timeline mode='left'>
            <Timeline.Item type='default'>
              <div
                dangerouslySetInnerHTML={{ __html: noticeContent }}
                className='notice-content-scroll notice-modal__content'
                onClick={handleNoticeContentClick}
              />
            </Timeline.Item>
          </Timeline>
        ) : null}
        {qrCodeImageURL ? (
          <aside className='notice-modal__qr-card'>
            <img
              src={qrCodeImageURL}
              alt={qrCodeCaption}
              className='notice-modal__qr-image'
            />
            <p>{qrCodeCaption}</p>
          </aside>
        ) : null}
      </div>
    );
  };

  const renderAnnouncementTimeline = () => {
    if (processedAnnouncements.length === 0) {
      return (
        <div className='py-12'>
          <Empty
            image={
              <IllustrationNoContent style={{ width: 150, height: 150 }} />
            }
            darkModeImage={
              <IllustrationNoContentDark style={{ width: 150, height: 150 }} />
            }
            description={t('暂无系统公告')}
          />
        </div>
      );
    }

    return (
      <div className='max-h-[55vh] overflow-y-auto pr-2 card-content-scroll'>
        <Timeline mode='left'>
          {processedAnnouncements.map((item, idx) => {
            const htmlContent = marked.parse(item.content || '');
            const htmlExtra = item.extra ? marked.parse(item.extra) : '';
            return (
              <Timeline.Item
                key={idx}
                type={item.type}
                time={`${item.relative ? item.relative + ' ' : ''}${item.time}`}
                extra={
                  item.extra ? (
                    <div
                      className='text-xs text-gray-500'
                      dangerouslySetInnerHTML={{ __html: htmlExtra }}
                    />
                  ) : null
                }
                className={item.isUnread ? '' : ''}
              >
                <div>
                  <div
                    className={item.isUnread ? 'shine-text' : ''}
                    dangerouslySetInnerHTML={{ __html: htmlContent }}
                  />
                </div>
              </Timeline.Item>
            );
          })}
        </Timeline>
      </div>
    );
  };

  const renderBody = () => {
    if (activeTab === 'inApp') {
      return renderMarkdownNotice();
    }
    return renderAnnouncementTimeline();
  };

  return (
    <>
      <Modal
        className='notice-modal'
        title={
          <div className='flex items-center justify-between w-full'>
            <span>{t('系统公告')}</span>
            <Tabs activeKey={activeTab} onChange={setActiveTab} type='button'>
              <TabPane
                tab={
                  <span className='flex items-center gap-1'>
                    <Bell size={14} /> {t('通知')}
                  </span>
                }
                itemKey='inApp'
              />
              <TabPane
                tab={
                  <span className='flex items-center gap-1'>
                    <Megaphone size={14} /> {t('系统公告')}
                  </span>
                }
                itemKey='system'
              />
            </Tabs>
          </div>
        }
        visible={visible}
        onCancel={onClose}
        footer={
          <div className='flex justify-end'>
            {!previewMode ? (
              <Button type='secondary' onClick={handleCloseTodayNotice}>
                {t('今日关闭')}
              </Button>
            ) : null}
            <Button type='primary' onClick={onClose}>
              {previewMode ? t('关闭预览') : t('关闭公告')}
            </Button>
          </div>
        }
        size={isMobile ? 'full-width' : 'large'}
        width={isMobile ? '100%' : 960}
      >
        {renderBody()}
      </Modal>
      <Modal
        className='notice-image-preview-modal'
        visible={Boolean(imagePreview)}
        onCancel={() => setImagePreview(null)}
        footer={null}
        centered
        width={isMobile ? '96vw' : 1100}
      >
        {imagePreview ? (
          <img
            src={imagePreview.src}
            alt={imagePreview.alt}
            className='notice-image-preview-modal__image'
          />
        ) : null}
      </Modal>
    </>
  );
};

export default NoticeModal;
