/**
 * @jsx React.DOM
 */

var React = require('react');
var i18n = require('../utils/i18n');
var Router = require('react-router');
var Link = Router.Link;
var RouteHandler=Router.RouteHandler;

module.exports = React.createClass({

    render: function () {
        return (
            <div className="ltt_c-page ltt_c-page-Lab">
                <ul className="ltt_c-page-Lab-sidebar">
                    <li><Link to="/lab/report/pie">{i18n.t('lab.multiDayPie')}</Link></li>
                    <li><Link to="/lab/report/lifeClass">{i18n.t('lab.lifeClass')}</Link></li>
                    <li><Link to="/lab/report/sunburst">{i18n.t('lab.sunburst')}</Link></li>
                </ul>
                <div className="ltt_c-page-Lab-content">
                    <RouteHandler/>
                </div>
            </div>
        );
    }

});
