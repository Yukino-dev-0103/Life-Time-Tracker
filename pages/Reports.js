/**
 * @jsx React.DOM
 */

var React = require('react');
var DateRangePicker = require('../components/DateRangePicker');
var Moment = require('moment');
var Q = require('q');
var _ = require('lodash');
var Router = require('react-router');
var RouteHandler = Router.RouteHandler;
var Sidebar = require('../components/Sidebar');
var Menu = require('../components/Menu');
var i18n = require('../utils/i18n');
/** const **/
var DATE_FORMAT = 'YYYY-MM-DD';

var Reports = React.createClass({
    mixins: [Router.State, Router.Navigation],
    render: function () {
        var defaultMenuIndex = 0;
        var menuItems = [{
            text: i18n.t('reports.overview'),
            key: 'overview',
            path: '/reports/overview',
            icon: 'fa fa-area-chart'
        }, {
            text: i18n.t('reports.today'),
            key: 'today',
            path: '/reports/today',
            icon: 'fa fa-sun-o'
        }, {
            text: i18n.t('reports.weekly'),
            key: 'weekly',
            path: '/reports/weekly',
            icon: 'fa fa-calendar'
        }, {
            text: i18n.t('reports.tags'),
            key: 'tags',
            path: '/reports/tags',
            icon: 'fa fa-tag'
        }, {
            text: i18n.t('reports.project'),
            key: 'project',
            path: '/reports/projects',
            icon: 'fa fa-rocket'
        }, {
            text: i18n.t('reports.relation'),
            key: 'relation',
            path: '/reports/relationship',
            icon: 'fa fa-users'
        }, {
            text: i18n.t('reports.classes'),
            key: 'classes',
            path: '/reports/classes',
            icon: 'fa fa-th-large'
        }, {
            text: i18n.t('reports.annual'),
            key: 'annual',
            path: '/reports/annual',
            icon: 'fa fa-newspaper-o'
        }];

        var pathname = this.getPath();

        var initialMenuItem = menuItems.filter(function (menuItem) {
            return menuItem.path === pathname;
        })[0];

        if (!initialMenuItem) {
            initialMenuItem = menuItems[defaultMenuIndex];
        }

        return (
            <section className="ltt_c-page ltt_c-page-reports">
                <Sidebar ref="sidebar">
                    <Menu items={menuItems} activeKey={initialMenuItem.key}/>
                </Sidebar>
                <RouteHandler className="ltt_c-page-reports-report"/>
            </section>
        );
    }

});

module.exports = Reports;
