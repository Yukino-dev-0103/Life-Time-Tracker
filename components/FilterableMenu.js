/**
 * FilterableMenu
 * @jsx React.DOM
 */

var React = require('react');
var i18n = require('../utils/i18n');
var SearchBox = require('./SearchBox');
var Menu = require('./Menu');

var FilterableMenu = React.createClass({

    getDefaultProps: function () {
        return {
            initialMenuItem: 'Overview'
        };
    },

    render: function() {
        return (
            <div className="ltt_c-filterableMenu">
                <SearchBox placeholder={i18n.t('editor.searchHere')} />
                <Menu items={this.props.items} activeKey={this.props.activeKey}
                    onMenuClick={this.props.onMenuClick}/>
            </div>
        );
    }

});

module.exports = FilterableMenu;
