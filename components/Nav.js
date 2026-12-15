/**
 * @jsx React.DOM
 */

var React = require('react');
var Menu = require('./Menu');
var Logo = require('./Logo');
var _ = require('lodash');
var Moment = require('moment');
var i18n = require('../utils/i18n');

var Nav = React.createClass({

    /**
     * @return {object}
     */
    render: function() {
        var items = [{
            text: i18n.t('nav.dashboard'),
            key: 'dashboard',
            path: 'dashboard',
            icon: 'fa fa-dashboard'
        }, {
            text: i18n.t('nav.reports'),
            key: 'reports',
            path: 'reports',
            icon: 'fa fa-bar-chart'
        }, {
            text: i18n.t('nav.logs'),
            key: 'logs',
            path: 'logs',
            icon: 'fa fa-file'
        }, {
            text: i18n.t('nav.projects'),
            key: 'projectManage',
            path: 'projectManage',
            icon: 'fa fa-rocket'
        }, {
            text: i18n.t('nav.tasks'),
            key: 'projects',
            path: 'projects',
            icon: 'fa fa-tasks'
        }, {
            text: i18n.t('nav.editor'),
            key: "logEditor",
            path: "/logEditor/" + new Moment().format('YYYY-MM-DD'),
            icon: "fa fa-edit"
        }, {
            text: i18n.t('nav.affects'),
            key: 'affects',
            path: "affects",
            icon: "fa fa-heartbeat"
        }, {
            text: i18n.t('nav.goals'),
            key: 'goals',
            path: 'goals',
            icon: "fa fa-trophy"
        }, {
            text: i18n.t('nav.calendar'),
            key: 'calendar',
            path: 'calendar',
            icon: 'fa fa-calendar'
        }, {
            text: i18n.t('nav.routine'),
            key: 'routine',
            path: 'routine',
            icon: 'fa fa-bullseye'
        }];

        return (
            <nav className="ltt_c-nav">
                <div className="ltt_c-nav-brand">
                    <Logo title="LTT"/>
                    <div className="ltt_c-nav-brand-text">
                        <span className="ltt_c-nav-brand-title">Life Time Tracker</span>
                        <span className="ltt_c-nav-brand-sub">{i18n.t('brand.subtitle')}</span>
                    </div>
                </div>
                <Menu
                    items={items}
                    activeKey={this.props.initialMenuItem}
                    onMenuClick={this.onMenuClick}
                />
            </nav>
        );
    },

    onMenuClick: function (menuItem) {
        if (_.isFunction(this.props.onMenuClick)) {
            this.props.onMenuClick(menuItem);
        }
    }

});

module.exports = Nav;
